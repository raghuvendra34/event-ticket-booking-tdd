import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import { authApi, bookingsApi, eventsApi } from "../api/client";
import type { BookingItem, EventItem } from "../types";

vi.mock("../api/client", () => ({
  authApi: { me: vi.fn() },
  eventsApi: { list: vi.fn(), search: vi.fn(), get: vi.fn() },
  bookingsApi: { book: vi.fn(), mine: vi.fn(), cancel: vi.fn() },
}));

const event: EventItem = {
  id: 1,
  event_code: "EVT-101",
  name: "React Summit",
  venue: "Civic Hall",
  category: "conference",
  event_time: "2027-06-15T18:00:00Z",
  price: "49.50",
  seats_available: 10,
};

const booking: BookingItem = {
  id: 7,
  user_id: 2,
  event_id: 1,
  tickets: 2,
  total_price: "99.00",
  status: "CONFIRMED",
  created_at: "2026-12-13T09:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "jwt-token");
  vi.mocked(authApi.me).mockResolvedValue({ id: 2, name: "Alex Rivera", email: "alex@example.com", role: "USER" });
  vi.mocked(eventsApi.list).mockResolvedValue([event]);
  vi.mocked(eventsApi.get).mockResolvedValue(event);
  vi.mocked(bookingsApi.mine).mockResolvedValue([booking]);
  vi.mocked(bookingsApi.cancel).mockResolvedValue({ ...booking, status: "CANCELLED" });
});

afterEach(() => localStorage.clear());

test("switches to My Bookings tab, confirms cancellation, and refreshes Discover on return", async () => {
  const user = userEvent.setup();
  render(<App />);

  expect(await screen.findByText("React Summit")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^my bookings$/i }));
  expect(await screen.findByText("Booking #7")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^cancel$/i }));
  await user.click(screen.getByRole("button", { name: /confirm cancel/i }));
  expect(bookingsApi.cancel).toHaveBeenCalledWith(7);
  expect(await screen.findByText("Cancelled")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^cancel$/i })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^discover$/i }));
  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  expect(eventsApi.list).toHaveBeenCalledTimes(2);
});
