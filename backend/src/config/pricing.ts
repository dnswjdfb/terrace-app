// 가격 정책. 금액 계산은 모두 이 파일의 규칙으로 서버에서만 한다.

/** 어센틱(선수 버전) 추가 금액 */
export const AUTHENTIC_EXTRA = 60_000;

/** 마킹 가격: 이름, 등번호 각각 */
export const PRINT_NAME_PRICE = 10_000;
export const PRINT_NUMBER_PRICE = 10_000;

/** 배송비: 할인 후 상품 금액이 기준 이상이면 무료 */
export const FREE_SHIPPING_THRESHOLD = 50_000;
export const SHIPPING_FEE = 3_000;

/** 한 상품을 한 번에 담을 수 있는 최대 수량 */
export const MAX_QUANTITY = 10;

export function printPrice(printName?: string | null, printNumber?: number | null) {
  return (printName ? PRINT_NAME_PRICE : 0) + (printNumber != null ? PRINT_NUMBER_PRICE : 0);
}

export function shippingFee(amountAfterDiscount: number) {
  return amountAfterDiscount === 0 || amountAfterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}
