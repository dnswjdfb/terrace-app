import { printPrice, shippingFee } from "../../config/pricing";
import { prisma } from "../../db/prisma";
import { basePrice, productSummaryDto } from "../products/dto";

const cartInclude = {
  variant: { include: { product: { include: { club: true, images: { orderBy: { sortOrder: "asc" as const }, take: 1 } } } } },
} as const;

/** 장바구니 항목을 읽고 서버 가격으로 금액을 계산한다 */
export async function getCart(userId: string) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: cartInclude,
  });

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
