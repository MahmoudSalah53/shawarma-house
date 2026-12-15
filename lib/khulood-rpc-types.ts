/**
 * Khulood (خلود) ↔ Shawarma House LiveKit RPC Contract (v1)
 */

export type KhuloodLang = "ar" | "en";

export type KhuloodPageId =
  | "home"
  | "menu"
  | "cart"
  | "my_orders"
  | "profile";

export const KHULOOD_PAGE_ROUTES: Record<KhuloodPageId, string> = {
  home: "/",
  menu: "/menu",
  cart: "/checkout",
  my_orders: "/user/order",
  profile: "/user/profile",
};

export interface ShawarmaNavigateRequest {
  v?: number;
  kind: "page" | "category" | "item";
  route: string;
  url?: string;
  title?: string;
  lang?: KhuloodLang;
  page?: KhuloodPageId | null;
  category_key?: string | null;
  category_id?: number | null;
  item_id?: number | null;
}

export interface ShawarmaSearchResultItem {
  item_id: number;
  name: string;
  name_en?: string;
  price_sar: number;
  category_key?: string;
  route: string;
  image_url?: string | null;
}

export interface ShawarmaSearchRequest {
  v?: number;
  query: string;
  route?: string;
  url?: string;
  lang?: KhuloodLang;
  results?: ShawarmaSearchResultItem[];
}

export interface ShawarmaCartModifierInput {
  group_id: number;
  option_id: number;
  name?: string;
  price_sar?: number;
  quantity?: number;
}

export interface ShawarmaCartAddRequest {
  v?: number;
  line_id: string;
  item_id: number;
  item_name?: string;
  quantity?: number;
  modifiers?: ShawarmaCartModifierInput[];
  notes?: string | null;
  unit_price_sar?: number;
  line_total_sar?: number;
  route?: string;
  lang?: KhuloodLang;
}

export interface ShawarmaCartUpdateRequest {
  v?: number;
  line_id: string;
  item_id?: number;
  quantity: number;
}

export interface ShawarmaCartLineSnapshot {
  line_id: string | null;
  item_id: number;
  name: string;
  quantity: number;
  option_ids: number[];
  line_total_sar: number;
}

export interface ShawarmaCartSnapshot {
  lines: ShawarmaCartLineSnapshot[];
  total_sar: number;
}

export interface ShawarmaRpcReply {
  ok: boolean;
  error?: string;
  message?: string;
  cart?: ShawarmaCartSnapshot;
}

export interface ShawarmaPageChangedPayload {
  route: string;
  title?: string;
}

export type ShawarmaCartChangedPayload = ShawarmaCartSnapshot;
