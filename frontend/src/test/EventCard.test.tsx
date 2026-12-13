import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { EventCard } from "../components/EventCard";
import type { EventItem } from "../types";

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 10,
  event_code: "CONF-2026",
  name: "React Summit",
  venue: "Civic Hall",
  category: "conference",
  event_time: "2026-06-15T18:00:00Z",
  price: "49.50",
  seats_available: 12,
  ...overrides,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
});

afterEach(() => vi.useRealTimers());

test("renders event name, venue, price, and seats left", () => {
  render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

  expect(screen.getByText("React Summit")).toBeInTheDocument();
  expect(screen.getByText(/civic hall/i)).toBeInTheDocument();
  expect(screen.getByText(/49\.50/)).toBeInTheDocument();
  expect(screen.getByText(/12\s+seats/i)).toBeInTheDocument();
});

test("disables Book button and shows Sold out when seats_available is 0", () => {
  render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />);

  expect(screen.getAllByText(/sold out/i).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: /book|sold out/i })).toBeDisabled();
});

test("disables Book button and shows Started when event_time is in the past", () => {
  render(<EventCard event={makeEvent({ event_time: "2026-05-01T10:00:00Z" })} onBook={vi.fn()} />);

  expect(screen.getAllByText(/started/i).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: /book|started/i })).toBeDisabled();
});

test("enables Book button for a future event with seats and calls onBook", async () => {
  const onBook = vi.fn();
  render(<EventCard event={makeEvent()} onBook={onBook} />);

  const bookBtn = screen.getByRole("button", { name: /^book/i });
  expect(bookBtn).toBeEnabled();
  await userEvent.setup().click(bookBtn);
  expect(onBook).toHaveBeenCalledWith(10, 1);
});

test("updates ticket count via TicketStepper and passes selected count to onBook", async () => {
  const user = userEvent.setup();
  const onBook = vi.fn();
  render(<EventCard event={makeEvent({ seats_available: 2 })} onBook={onBook} />);

  const inc = screen.getByRole("button", { name: /increase/i });
  await user.click(inc);
  expect(inc).toBeDisabled();
  await user.click(screen.getByRole("button", { name: /^book/i }));
  expect(onBook).toHaveBeenCalledWith(10, 2);
});

test("hides TicketStepper controls when event is sold out or started", () => {
  const { rerender } = render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />);
  expect(screen.queryByRole("button", { name: /increase|decrease/i })).not.toBeInTheDocument();

  rerender(<EventCard event={makeEvent({ event_time: "2026-05-01T10:00:00Z" })} onBook={vi.fn()} />);
  expect(screen.queryByRole("button", { name: /increase|decrease/i })).not.toBeInTheDocument();
});
