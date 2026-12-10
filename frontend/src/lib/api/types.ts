// 백엔드 응답 타입. backend/src/modules/**/dto.ts, routes.ts 와 맞춘다.

export type KitPattern = "solid" | "stripes" | "hoops" | "halves" | "sash" | "sleeves";
export type KitType = "home" | "away" | "third";
/** [패턴, 바탕색, 보조색, 트림색] */
export type KitSpec = readonly [KitPattern, string, string, string];
export type Size = "S" | "M" | "L" | "XL" | "XXL";
export type Edition = "REPLICA" | "AUTHENTIC";
export type OrderStatus = "PENDING" | "PAID" | "PREPARING" | "SHIPPING" | "DELIVERED" | "CANCELED";

export type Club = {
  slug: string;
  name: string;
  nameKo: string;
  short: string;
  brand: string;
  accent: string;
  /** 엠블럼 이미지 주소 (로컬 전용, 없을 수 있음) */
  crest: string | null;
  /** 리그 slug */
  league?: string;
};

/** 자유 라이선스 사진 + 출처 (출처 표기가 라이선스 조건) */
export type Photo = { url: string; alt: string; credit: string; license: string; source: string };

export type League = {
  slug: string;
  name: string;
  nameKo: string;
  country: string;
  photo: Photo | null;
  clubs: Club[];
};

export type ClubDetail = Club & {
  symbol: string | null;
  photo: Photo | null;
  leagueInfo: { slug: string; name: string; nameKo: string };
};

export type ProductImage = { url: string; alt: string; credit: string | null };

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  season: string;
  kitType: KitType;
  kit: KitSpec;
  price: number;
  salePrice: number | null;
  club: Club;
  image: ProductImage | null;
};

export type Variant = { id: string; size: Size; edition: Edition; price: number; stock: number };

export type ProductDetail = Omit<ProductSummary, "club"> & {
  club: ClubDetail;
  description: string;
  images: ProductImage[];
  variants: Variant[];
  printPrice: { name: number; number: number };
  /** 마킹 바로 선택용 1군 선수 (명단이 없는 클럽은 빈 배열) */
  players: Player[];
  rating: { average: number; count: number };
};

export type Player = { number: number; name: string; printName: string; position: "GK" | "DF" | "MF" | "FW"; captain: boolean };

/** 홈 화면 "인기 선수 마킹" */
export type FeaturedPlayer = {
  club: Club;
  player: Player;
  product: { slug: string; kit: KitSpec; price: number; image: string | null };
};

export type Review = {
  id: string;
  rating: number;
  fit: "SMALL" | "TRUE_TO_SIZE" | "LARGE";
  content: string;
  createdAt: string;
  author: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
};

export type CartItem = {
  id: string;
  quantity: number;
  printName: string | null;
  printNumber: number | null;
  unitPrice: number;
  printPrice: number;
  lineTotal: number;
  variant: { id: string; size: Size; edition: Edition; stock: number };
  product: ProductSummary;
  available: boolean;
};

export type Cart = {
  items: CartItem[];
  summary: { count: number; itemsTotal: number; shippingFee: number; total: number };
};

export type OrderItem = {
  id: string;
  productSlug: string;
  productName: string;
  clubName: string;
  size: Size;
  edition: Edition;
  unitPrice: number;
  printName: string | null;
  printNumber: number | null;
  printPrice: number;
  quantity: number;
  lineTotal: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  itemsTotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  recipient: string;
  phone: string;
  zipCode: string;
  address1: string;
  address2: string | null;
  memo: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItem[];
  payment: { method: string | null; status: string; approvedAt: string | null } | null;
  coupon: { code: string; name: string } | null;
};

export type Address = {
  id: string;
  label: string | null;
  recipient: string;
  phone: string;
  zipCode: string;
  address1: string;
  address2: string | null;
  isDefault: boolean;
};

/** 실패 응답 */
export type ApiErrorBody = { message: string; errors?: Record<string, string[] | undefined> };

/** GET /api/search 결과 */
export type SearchPlayer = { player: Player; club: Club; product: { slug: string; image: string | null } };
export type SearchResult = { products: ProductSummary[]; players: SearchPlayer[] };
