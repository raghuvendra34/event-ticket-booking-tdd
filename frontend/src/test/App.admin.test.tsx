import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import { authApi, eventsApi } from "../api/client";
import type { EventItem } from "../types";

vi.mock("../api/client", () => ({
  authApi: { me: vi.fn() },
  eventsApi: { list: vi.fn(), search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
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

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "admin-jwt");
  vi.mocked(authApi.me).mockResolvedValue({ id: 1, name: "System Admin", email: "admin@example.com", role: "ADMIN" });
  vi.mocked(eventsApi.list).mockResolvedValue([event]);
  vi.mocked(eventsApi.addSeats).mockResolvedValue({ ...event, seats_available: 25 });
});

afterEach(() => localStorage.clear());

test("switches to Admin tab, adds seats, and refreshes Discover on return", async () => {
  const user = userEvent.setup();
  render(<App />);

  expect(await screen.findByText("React Summit")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^admin$/i }));
  expect(await screen.findByRole("heading", { name: /admin console/i })).toBeInTheDocument();

  await user.type(screen.getByLabelText(/add seats for react summit/i), "15");
  await user.click(screen.getByRole("button", { name: /\+ add seats/i }));
  expect(eventsApi.addSeats).toHaveBeenCalledWith(1, 15);
  expect(await screen.findByText("25 seats")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^discover$/i }));
  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  expect(eventsApi.list).toHaveBeenCalledTimes(3);
});
