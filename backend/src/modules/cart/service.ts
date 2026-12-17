import { printPrice, shippingFee } from "../../config/pricing";
import { prisma } from "../../db/prisma";
import { HttpError } from "../../lib/http";
import { basePrice, productSummaryDto } from "../products/dto";

const variantInclude = {
  product: { include: { club: true, images: { orderBy: { sortOrder: "asc" as const }, take: 1 } } },
} as const;

const cartInclude = { variant: { include: variantInclude } } as const;

/** 바로 구매처럼 장바구니를 거치지 않는 주문 항목 */
export type ItemInput = {
  variantId: string;
  quantity: number;
  printName?: string | null;
  printNumber?: number | null;
};

type Row = {
  id: string;
  quantity: number;
  printName: string | null;
  printNumber: number | null;
  variant: Awaited<ReturnType<typeof loadVariant>> & {};
};

function loadVariant(id: string) {
  return prisma.productVariant.findUnique({ where: { id }, include: variantInclude });
}

/** 항목 목록을 서버 가격으로 계산해 장바구니 모양으로 만든다 */
function toCart(rows: Row[]) {
  const items = rows.map((row) => {
    const { variant } = row;
    const product = variant.product;
    const unitPrice = basePrice(product) + variant.priceDelta;
    const print = printPrice(row.printName, row.printNumber);
    return {
      id: row.id,
      quantity: row.quantity,
      printName: row.printName,
      printNumber: row.printNumber,
      unitPrice,
      printPrice: print,
      lineTotal: (unitPrice + print) * row.quantity,
      variant: { id: variant.id, size: variant.size, edition: variant.edition, stock: variant.stock },
      product: productSummaryDto(product),
      available: product.status === "ACTIVE" && variant.stock >= row.quantity,
    };
  });

  const itemsTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const fee = shippingFee(itemsTotal);
  return {
    items,
    summary: {
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      itemsTotal,
      shippingFee: fee,
      total: itemsTotal + fee,
    },
  };
}

/** 장바구니 항목을 읽고 서버 가격으로 금액을 계산한다 */
export async function getCart(userId: string) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: cartInclude,
  });
  return toCart(rows);
}

/** 바로 구매: 장바구니에 담지 않은 항목을 장바구니와 같은 모양으로 계산한다 */
export async function quoteItems(inputs: ItemInput[]) {
  const rows: Row[] = [];
  for (const [i, input] of inputs.entries()) {
    const variant = await loadVariant(input.variantId);
    if (!variant || variant.product.status !== "ACTIVE") throw new HttpError(404, "상품을 찾을 수 없어요.");
    rows.push({
      id: `direct-${i}`,
      quantity: input.quantity,
      printName: input.printName ?? null,
      printNumber: input.printNumber ?? null,
      variant,
    });
  }
  return toCart(rows);
}
