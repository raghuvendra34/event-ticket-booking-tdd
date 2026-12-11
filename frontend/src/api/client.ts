import axios from "axios";
import type { BookingItem, EventItem, EventPayload, SearchFilters, User } from "../types";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authApi = {
  register: (data: { name: string; email: string; password: string }) => api.post<User>("/api/auth/register", data).then((r) => r.data),
  login: (data: { email: string; password: string }) => api.post<{ access_token: string }>("/api/auth/login", data).then((r) => r.data),
  me: () => api.get<User>("/api/auth/me").then((r) => r.data),
};

export const eventsApi = {
  list: () => api.get<EventItem[]>("/api/events").then((r) => r.data),
  search: (params: SearchFilters) =>
    api.get<EventItem[]>("/api/events/search", { params: Object.fromEntries(Object.entries(params).filter(([, v]) => v)) }).then((r) => r.data),
  get: (id: number) => api.get<EventItem>(`/api/events/${id}`).then((r) => r.data),
  create: (data: EventPayload) => api.post<EventItem>("/api/events", data).then((r) => r.data),
  update: (id: number, data: Partial<EventPayload>) => api.put<EventItem>(`/api/events/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete(`/api/events/${id}`),
  addSeats: (id: number, seats: number) => api.post<EventItem>(`/api/events/${id}/add-seats`, { seats }).then((r) => r.data),
};

export const bookingsApi = {
  book: (eventId: number, tickets: number) => api.post<BookingItem>(`/api/events/${eventId}/book`, { tickets }).then((r) => r.data),
  mine: () => api.get<BookingItem[]>("/api/bookings/me").then((r) => r.data),
  cancel: (bookingId: number) => api.post<BookingItem>(`/api/bookings/${bookingId}/cancel`).then((r) => r.data),
};
