import type { Edition, KitType, OrderStatus } from "./api/types";

export const formatPrice = (won: number) => `${won.toLocaleString("ko-KR")}원`;

export const KIT_TYPES: { value: KitType; label: string }[] = [
  { value: "home", label: "홈" },
  { value: "away", label: "어웨이" },
  { value: "third", label: "서드" },
];

export const kitLabel = (t: KitType) => KIT_TYPES.find((k) => k.value === t)?.label ?? t;

export const EDITION_LABEL: Record<Edition, string> = { REPLICA: "레플리카", AUTHENTIC: "어센틱" };

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "결제 대기",
  PAID: "결제 완료",
  PREPARING: "상품 준비 중",
  SHIPPING: "배송 중",
  DELIVERED: "배송 완료",
  CANCELED: "주문 취소",
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

/** 영문 유니폼 이름 (스토어 표기) */
export const KIT_EN: Record<KitType, string> = { home: "Home", away: "Away", third: "Third" };
