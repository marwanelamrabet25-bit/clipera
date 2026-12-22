export type BookingStatus = "pending" | "accepted" | "confirmed" | "refused" | "cancelled" | "expired" | "completed";
export type LocationType = "salon" | "home";
export type BookingSource = "public" | "manual";

export type Client = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  source: BookingSource;
  created_at: string;
};

export type Booking = {
  id: string;
  reference: string;
  client_id: string | null;
  service_id: string | null;
  service_name: string;
  duration_minutes: number;
  starts_at: string;
  ends_at: string;
  blocked_from: string;
  blocked_until: string;
  location_type: LocationType;
  address_line: string | null;
  postal_code: string | null;
  city: string | null;
  distance_km: number | null;
  price_cents: number;
  regular_price_cents: number;
  travel_fee_cents: number;
  price_kind: "promo" | "regular" | "custom";
  promotion_label: string | null;
  client_comment: string | null;
  internal_note: string | null;
  status: BookingStatus;
  source: BookingSource;
  expires_at: string | null;
  accepted_at: string | null;
  confirmed_at: string | null;
  refused_at: string | null;
  refusal_reason: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  cancelled_by: "admin" | "client" | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  anonymized_at: string | null;
  /** E-mail saisi pour cette réservation s'il diffère de la fiche client (prioritaire). */
  contact_email: string | null;
  /** Téléphone saisi pour cette réservation s'il diffère de la fiche client (prioritaire). */
  contact_phone: string | null;
};

export type BookingWithClient = Booking & { client: Pick<Client, "id" | "first_name" | "last_name" | "email" | "phone"> | null };

export const BOOKING_COLUMNS =
  "id, reference, client_id, service_id, service_name, duration_minutes, starts_at, ends_at, blocked_from, blocked_until, location_type, address_line, postal_code, city, distance_km, price_cents, regular_price_cents, travel_fee_cents, price_kind, promotion_label, client_comment, internal_note, status, source, expires_at, accepted_at, confirmed_at, refused_at, refusal_reason, cancelled_at, cancel_reason, cancelled_by, completed_at, created_at, updated_at, anonymized_at, contact_email, contact_phone";

export const BOOKING_WITH_CLIENT = `${BOOKING_COLUMNS}, client:clients(id, first_name, last_name, email, phone)`;

export type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_cents: number;
  active: boolean;
  sort_order: number;
};

export type Promotion = {
  id: string;
  service_id: string;
  label: string;
  price_cents: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  applies_on: "appointment" | "request";
};

export type Settings = {
  business_name: string;
  admin_display_name: string | null;
  admin_notification_email: string | null;
  public_location_label: string;
  salon_address: string | null;
  base_latitude: number | null;
  base_longitude: number | null;
  timezone: string;
  booking_enabled: boolean;
  slot_interval_minutes: number;
  buffer_minutes: number;
  min_notice_minutes: number;
  max_advance_days: number;
  pending_hold_hours: number;
  confirmation_window_hours: number;
  client_cancel_cutoff_hours: number;
  max_active_requests_per_contact: number;
  home_service_enabled: boolean;
  travel_radius_km: number | null;
  travel_accepted_cities: string[];
  travel_fee_cents: number;
  travel_minutes: number;
  request_receipt_enabled: boolean;
  reminders_enabled: boolean;
  reminder_hours_before: number;
  ics_feed_include_accepted: boolean;
  retention_months: number;
};

export const SETTINGS_COLUMNS =
  "business_name, admin_display_name, admin_notification_email, public_location_label, salon_address, base_latitude, base_longitude, timezone, booking_enabled, slot_interval_minutes, buffer_minutes, min_notice_minutes, max_advance_days, pending_hold_hours, confirmation_window_hours, client_cancel_cutoff_hours, max_active_requests_per_contact, home_service_enabled, travel_radius_km, travel_accepted_cities, travel_fee_cents, travel_minutes, request_receipt_enabled, reminders_enabled, reminder_hours_before, ics_feed_include_accepted, retention_months";

export type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  booking_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type TimeBlock = {
  id: string;
  starts_at: string;
  ends_at: string;
  kind: "block" | "closure" | "vacation";
  label: string | null;
  all_day: boolean;
};

export type OpeningHour = { id: string; weekday: number; start_time: string; end_time: string };
