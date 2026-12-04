import { apiClient } from "./api-client";
import { requireData } from "./api-result";

export type MarketplaceKind = "BOOK" | "DEVICE";
export type OfferType = "LOAN" | "SALE" | "RENTAL" | "TEMPORARY_EXCHANGE" | "PERMANENT_EXCHANGE";
export type OfferCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
export type OfferCurrency = "ILS" | "JOD" | "USD";
type ItemDetails = Partial<Record<"author" | "course_code" | "course_name" | "model" | "category" | "exchange_target", string>>;
interface OfferFields {
  title: string;
  description: string;
  item_type: MarketplaceKind;
  offer_type: OfferType;
  item_condition: OfferCondition;
  item_details: ItemDetails;
  price?: number;
  currency?: OfferCurrency;
  duration_days?: number;
  /** Optional published contact number: 10 digits starting with 059 or 056. */
  contact_phone?: string | null;
}
type CreateOfferFields = Pick<OfferFields, "title" | "description" | "item_type" | "item_condition" | "contact_phone"> & { offer_type: "LOAN" };
export interface MarketplaceOffer extends Omit<OfferFields, "price" | "item_details"> {
  id: number;
  owner: { id: number; full_name: string };
  availability_status: "ACTIVE" | "PAUSED" | "RESERVED" | "CLOSED";
  price?: string | number;
  deposit?: string | number;
  item_details?: ItemDetails;
  contact_phone?: string | null;
}
interface MarketplaceRequest {
  id: number;
  offer_id: number;
  offer?: { title: string };
  requester?: { full_name: string };
  message: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN" | "CANCELLED";
  created_at: string;
}

export const offerConditions = {
  "ممتازة": "LIKE_NEW",
  "جيدة جداً": "GOOD",
  "جيدة": "FAIR",
} satisfies Record<string, OfferCondition>;

export const conditionLabels = {
  NEW: "ممتازة",
  LIKE_NEW: "ممتازة",
  GOOD: "جيدة جداً",
  FAIR: "جيدة",
} as const;

export const marketplaceService = {
  async offers(kind: MarketplaceKind, signal?: AbortSignal) {
    return requireData(await apiClient.all<MarketplaceOffer>("/marketplace/offers?item_type=" + kind, signal));
  },
  async publish(fields: CreateOfferFields) {
    return requireData(await apiClient.post<MarketplaceOffer>("/marketplace/offers", fields));
  },
  async request(id: string, message: string) {
    return requireData(await apiClient.post("/marketplace/offers/" + encodeURIComponent(id) + "/requests", { message: message || null }));
  },
  async outgoing(signal?: AbortSignal) {
    return requireData(await apiClient.all<MarketplaceRequest>("/students/me/marketplace-requests", signal));
  },
  async incoming(signal?: AbortSignal) {
    const offers = requireData(await apiClient.all<MarketplaceOffer>("/students/me/marketplace-offers", signal));
    const lists = await Promise.all(offers.filter((offer) => offer.availability_status === "ACTIVE").map(async (offer) => ({
      offer,
      requests: requireData(await apiClient.all<MarketplaceRequest>("/marketplace/offers/" + offer.id + "/requests", signal)),
    })));
    return lists.flatMap(({ offer, requests }) => requests.filter((request) => request.status === "PENDING").map((request) => ({ offer, request })));
  },
  async respond(id: string, action: "accept" | "reject" | "withdraw", fields?: { return_due_date?: string; exchange_item?: string }) {
    return requireData(await apiClient.post("/marketplace-requests/" + encodeURIComponent(id) + "/" + action, fields));
  },
};
