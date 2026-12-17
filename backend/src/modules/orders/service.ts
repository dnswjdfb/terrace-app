import { randomBytes } from "node:crypto";
import { printPrice, shippingFee } from "../../config/pricing";
import { prisma } from "../../db/prisma";
import type { Coupon, Prisma } from "../../generated/prisma/client";
import { HttpError } from "../../lib/http";
import { basePrice } from "../products/dto";
import type { ItemInput } from "../cart/service";

type Tx = Prisma.TransactionClient;

const PAID_STATUSES = ["PAID", "PREPARING", "SHIPPING", "DELIVERED"] as const;

/** T20261208-7K3QX9 형태 */
function newOrderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 헷갈리는 0/O, 1/I 제외
  const rand = [...randomBytes(6)].map((b) => alphabet[b % alphabet.length]).join("");
  return `T${ymd}-${rand}`;
}

/** 쿠폰 검사 + 할인 금액 계산 */
export async function calcCouponDiscount(tx: Tx, userId: string, code: string, itemsTotal: number) {
  const coupon = await tx.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  const now = new Date();
  if (!coupon || !coupon.isActive || coupon.startsAt > now || coupon.endsAt < now) {
    throw new HttpError(400, "사용할 수 없는 쿠폰이에요.", { couponCode: ["사용할 수 없는 쿠폰이에요."] });
  }
  if (itemsTotal < coupon.minOrderAmount) {
    const msg = `${coupon.minOrderAmount.toLocaleString("ko-KR")}원 이상 주문 시 쓸 수 있어요.`;
    throw new HttpError(400, msg, { couponCode: [msg] });
  }
  const used = await tx.order.findFirst({
    where: { userId, couponId: coupon.id, status: { in: [...PAID_STATUSES] } },
  });
  if (used) throw new HttpError(400, "이미 사용한 쿠폰이에요.", { couponCode: ["이미 사용한 쿠폰이에요."] });

  return { coupon, discount: discountOf(coupon, itemsTotal) };
}

function discountOf(coupon: Coupon, itemsTotal: number) {
  const raw = coupon.type === "PERCENT" ? Math.floor((itemsTotal * coupon.value) / 100) : coupon.value;
  return Math.min(raw, coupon.maxDiscount ?? Infinity, itemsTotal);
}

type Shipping = {
  recipient: string;
  phone: string;
  zipCode: string;
  address1: string;
  address2?: string | null;
  memo?: string | null;
};

/**
 * 장바구니(또는 바로 구매 항목)로 주문을 만든다 (결제 전, PENDING).
 * 금액은 모두 DB 가격으로 다시 계산하고, 재고는 결제 승인 때 차감한다.
 */
export async function createOrderFromCart(
  userId: string,
  shipping: Shipping,
  couponCode?: string | null,
  direct?: ItemInput[],
) {
  return prisma.$transaction(async (tx) => {
    const variantInclude = { product: { include: { club: true } } } as const;
    const cart = direct
      ? await (async () => {
          // 트랜잭션 안에서는 쿼리를 하나씩 실행한다
          const rows = [];
          for (const d of direct) {
            const variant = await tx.productVariant.findUnique({ where: { id: d.variantId }, include: variantInclude });
            if (!variant) throw new HttpError(404, "상품을 찾을 수 없어요.");
            rows.push({ variant, quantity: d.quantity, printName: d.printName ?? null, printNumber: d.printNumber ?? null });
          }
          return rows;
        })()
      : await tx.cartItem.findMany({ where: { userId }, include: { variant: { include: variantInclude } } });
    if (cart.length === 0) throw new HttpError(400, "장바구니가 비어 있어요.");

    const items = cart.map((row) => {
      const { variant } = row;
      const { product } = variant;
      if (product.status !== "ACTIVE") throw new HttpError(409, `판매가 중지된 상품이 있어요: ${product.name}`);
      if (variant.stock < row.quantity) {
        throw new HttpError(409, `재고가 부족해요: ${product.name} ${variant.size} (남은 수량 ${variant.stock}개)`);
      }
      const unitPrice = basePrice(product) + variant.priceDelta;
      const print = printPrice(row.printName, row.printNumber);
      return {
        variantId: variant.id,
        productSlug: product.slug,
        productName: product.name,
        clubName: product.club.nameKo,
        size: variant.size,
        edition: variant.edition,
        unitPrice,
        printName: row.printName,
        printNumber: row.printNumber,
        printPrice: print,
        quantity: row.quantity,
        lineTotal: (unitPrice + print) * row.quantity,
      };
    });

    const itemsTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const { coupon, discount } = couponCode
      ? await calcCouponDiscount(tx, userId, couponCode, itemsTotal)
      : { coupon: null, discount: 0 };
    const fee = shippingFee(itemsTotal - discount);

    return tx.order.create({
      data: {
        orderNumber: newOrderNumber(),
        userId,
        itemsTotal,
        discountAmount: discount,
        shippingFee: fee,
        totalAmount: itemsTotal - discount + fee,
        couponId: coupon?.id,
        ...shipping,
        items: { create: items },
      },
      include: { items: true },
    });
  });
}

/**
 * 결제 승인 (지금은 가상 결제, 이후 토스페이먼츠 승인 API로 교체).
 * 1) 클라이언트가 보낸 금액이 주문 금액과 같은지 확인 (위변조 방지)
 * 2) 재고를 조건부로 차감: stock >= 수량일 때만 줄여서 마이너스 재고를 막는다
 * 3) 하나라도 실패하면 트랜잭션 전체를 되돌린다
 */
export async function payOrder(userId: string, orderNumber: string, amount: number, method: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { orderNumber, userId }, include: { items: true } });
    if (!order) throw new HttpError(404, "주문을 찾을 수 없어요.");
    if (order.status !== "PENDING") throw new HttpError(409, "이미 처리된 주문이에요.");
    if (amount !== order.totalAmount) throw new HttpError(400, "결제 금액이 주문 금액과 달라요.");

    // 같은 쿠폰으로 만든 주문 두 개를 동시에 결제하는 경우를 막는다
    if (order.couponId) {
      const used = await tx.order.findFirst({
        where: { userId, couponId: order.couponId, status: { in: [...PAID_STATUSES] } },
      });
      if (used) throw new HttpError(409, "이미 사용한 쿠폰이 적용된 주문이에요. 주문을 다시 해 주세요.");
    }

    for (const item of order.items) {
      if (!item.variantId) throw new HttpError(409, `판매가 종료된 상품이 있어요: ${item.productName}`);
      const { count } = await tx.productVariant.updateMany({
        where: { id: item.variantId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (count === 0) throw new HttpError(409, `재고가 부족해요: ${item.productName} ${item.size}`);
    }

    const now = new Date();
    await tx.payment.create({
      data: {
        orderId: order.id,
        provider: "MOCK",
        paymentKey: `mock_${randomBytes(12).toString("hex")}`,
        method,
        amount,
        status: "DONE",
        approvedAt: now,
      },
    });

    // 결제한 항목만 장바구니에서 뺀다
    await tx.cartItem.deleteMany({
      where: {
        userId,
        OR: order.items.map((i) => ({
          variantId: i.variantId!,
          printName: i.printName,
          printNumber: i.printNumber,
        })),
      },
    });

    return tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: now } });
  });
}

/** 주문 취소: 결제 전이면 상태만 바꾸고, 결제 후(배송 전)면 재고를 되돌린다 */
export async function cancelOrder(userId: string, orderNumber: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { orderNumber, userId }, include: { items: true } });
    if (!order) throw new HttpError(404, "주문을 찾을 수 없어요.");
    if (!["PENDING", "PAID", "PREPARING"].includes(order.status)) {
      throw new HttpError(409, "배송이 시작된 주문은 취소할 수 없어요.");
    }

    if (order.status !== "PENDING") {
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      await tx.payment.update({ where: { orderId: order.id }, data: { status: "CANCELED" } });
    }

    return tx.order.update({
      where: { id: order.id },
      data: { status: "CANCELED", canceledAt: new Date() },
    });
  });
}
