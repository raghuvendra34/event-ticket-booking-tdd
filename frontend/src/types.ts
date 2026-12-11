export interface User {
  id: number;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  description?: string;
  venue: string;
  category: string;
  event_time: string;
  price: string;
  seats_available: number;
}

export interface EventPayload {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_time: string;
  price: string;
  seats_available: number;
}

export interface BookingItem {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: string;
  status: "CONFIRMED" | "CANCELLED";
  created_at: string;
}

export interface SearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: string;
  max_price?: string;
}
