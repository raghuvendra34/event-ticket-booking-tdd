import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { bookingsApi, eventsApi } from "../api/client";
import { MyBookings } from "../components/MyBookings";
import type { BookingItem, EventItem } from "../types";

vi.mock("../api/client", () => ({
  bookingsApi: { mine: vi.fn(), cancel: vi.fn() },
  eventsApi: { get: vi.fn() },
}));

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 10,
  event_code: "EVT-201",
  name: "React Summit",
  venue: "Civic Hall",
  category: "conference",
  event_time: "2027-01-15T18:00:00Z",
  price: "85.00",
  seats_available: 10,
  ...overrides,
});

const makeBooking = (overrides: Partial<BookingItem> = {}): BookingItem => ({
  id: 1,
  user_id: 2,
  event_id: 10,
  tickets: 2,
  total_price: "170.00",
  status: "CONFIRMED",
  created_at: "2026-12-13T09:00:00Z",
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-13T12:00:00Z"));
});

afterEach(() => vi.useRealTimers());

test("sorts upcoming confirmed bookings soonest first and shows unit price only for multi-ticket bookings", async () => {
  vi.mocked(bookingsApi.mine).mockResolvedValueOnce([
    makeBooking({ id: 1, event_id: 10, status: "CONFIRMED", tickets: 1, total_price: "50.00" }),
    makeBooking({ id: 2, event_id: 11, status: "CONFIRMED", tickets: 2, total_price: "170.00" }),
    makeBooking({ id: 3, event_id: 12, status: "CANCELLED", tickets: 1, total_price: "35.00" }),
    makeBooking({ id: 4, event_id: 13, status: "CONFIRMED", tickets: 1, total_price: "25.00" }),
  ]);
  vi.mocked(eventsApi.get)
    .mockResolvedValueOnce(makeEvent({ id: 10, event_code: "EVT-301", name: "Later Summit", event_time: "2027-03-01T18:00:00Z" }))
    .mockResolvedValueOnce(makeEvent({ id: 11, event_code: "EVT-201", name: "React Summit", event_time: "2027-01-15T18:00:00Z" }))
    .mockResolvedValueOnce(makeEvent({ id: 12, event_code: "EVT-202", name: "Jazz Night", event_time: "2027-02-01T18:00:00Z" }))
    .mockResolvedValueOnce(makeEvent({ id: 13, event_code: "EVT-203", name: "Past Workshop", event_time: "2026-12-01T10:00:00Z" }));

  render(<MyBookings />);

  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
    "React Summit",
    "Later Summit",
    "Past Workshop",
    "Jazz Night",
  ]);
  expect(screen.getByText("2 tickets")).toBeInTheDocument();
  expect(screen.getByText("$85.00 each")).toBeInTheDocument();
  expect(screen.queryByText(/\$50\.00 each|\$35\.00 each|\$25\.00 each/)).not.toBeInTheDocument();
  expect(screen.getByText(/in 34 days/i)).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /^cancel$/i })).toHaveLength(2);
});

test("opens a confirmation dialog stating returned ticket count before cancelling", async () => {
  const active = makeBooking({ id: 42, event_id: 10, tickets: 2, status: "CONFIRMED" });
  const onCancelled = vi.fn();
  const user = userEvent.setup();

  vi.mocked(bookingsApi.mine).mockResolvedValueOnce([active]);
  vi.mocked(eventsApi.get).mockResolvedValueOnce(makeEvent({ id: 10 }));
  vi.mocked(bookingsApi.cancel).mockResolvedValueOnce({ ...active, status: "CANCELLED" });

  render(<MyBookings onCancelled={onCancelled} />);
  await user.click(await screen.findByRole("button", { name: /^cancel$/i }));

  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText(/2 tickets will be returned/i)).toBeInTheDocument();
  expect(bookingsApi.cancel).not.toHaveBeenCalled();

  await user.click(within(dialog).getByRole("button", { name: /keep/i }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(bookingsApi.cancel).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: /^cancel$/i }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: /confirm cancel/i }));

  expect(bookingsApi.cancel).toHaveBeenCalledWith(42);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(await screen.findByText("Cancelled")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^cancel$/i })).not.toBeInTheDocument();
  expect(onCancelled).toHaveBeenCalledTimes(1);
});

test("shows empty state and error retry state", async () => {
  vi.mocked(bookingsApi.mine).mockRejectedValueOnce(new Error("fail")).mockResolvedValueOnce([]);

  render(<MyBookings />);
  expect(await screen.findByRole("alert")).toBeInTheDocument();

  await userEvent.setup().click(screen.getByRole("button", { name: /retry/i }));
  expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
});
