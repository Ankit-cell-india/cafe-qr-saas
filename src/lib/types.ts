export type CafeStatus = 'trial' | 'active' | 'paused';
export type UserRole = 'SUPER_ADMIN' | 'CAFE_OWNER';
export type OfferType = 'WELCOME' | 'BIRTHDAY' | 'FESTIVAL' | 'WINBACK';
export type CampaignTriggerType = 'BIRTHDAY' | 'WINBACK' | 'FESTIVAL';
export type RedemptionStatus = 'ISSUED' | 'REDEEMED';
export type ReviewRoute = 'GOOGLE' | 'PRIVATE';

export interface Cafe {
  id: number;
  name: string;
  slug: string;
  accent_color: string;
  staff_pin: string;
  status: CafeStatus;
  monthly_msg_limit: number;
  google_review_url: string | null;
  created_at: string;
}

export interface User {
  id: number;
  email: string;
  password_hash: string;
  role: UserRole;
  cafe_id: number | null;
  created_at: string;
}

export interface Customer {
  id: number;
  cafe_id: number;
  name: string;
  phone: string;
  dob_day: number;
  dob_month: number;
  dob_year: number | null;
  visit_count: number;
  last_visit_at: string;
  whatsapp_opt_in: number;
  opted_out: number;
  created_at: string;
}

export interface Offer {
  id: number;
  cafe_id: number;
  title: string;
  discount_percent: number;
  type: OfferType;
  tone_notes: string | null;
  is_active: number;
  created_at: string;
}

export interface Redemption {
  id: number;
  cafe_id: number;
  customer_id: number;
  offer_id: number;
  code: string;
  table_number: string | null;
  status: RedemptionStatus;
  redeemed_at: string | null;
  created_at: string;
}

export interface MessageLog {
  id: number;
  cafe_id: number;
  customer_id: number;
  trigger_type: string;
  message_body: string;
  channel: string;
  status: string;
  created_at: string;
}

export interface Review {
  id: number;
  cafe_id: number;
  customer_id: number | null;
  redemption_id: number | null;
  rating: number;
  feedback_text: string | null;
  routed_to: ReviewRoute;
  created_at: string;
}

export interface SessionPayload {
  userId: number;
  email: string;
  role: UserRole;
  cafeId: number | null;
}
