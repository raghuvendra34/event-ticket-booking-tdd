import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import { authApi, bookingsApi, eventsApi } from "../api/client";
import type { EventItem } from "../types";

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
  seats_available: 3,
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "jwt-token");
  vi.mocked(authApi.me).mockResolvedValue({ id: 2, name: "Raghuvendra", email: "raghu@example.com", role: "USER" });
  vi.mocked(eventsApi.list)
    .mockResolvedValueOnce([event])
    .mockResolvedValueOnce([{ ...event, seats_available: 0 }]);
  vi.mocked(bookingsApi.book).mockRejectedValueOnce({
    response: { status: 409, data: { detail: "Not enough seats available" } },
  });
});

afterEach(() => localStorage.clear());

test("shows clear error banner, refreshes stale seats on booking failure, and dismisses cleanly", async () => {
  const user = userEvent.setup();
  render(<App />);

  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^book$/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Not enough seats available");
  expect(eventsApi.list).toHaveBeenCalledTimes(2);
  expect(await screen.findByRole("button", { name: /sold out/i })).toBeDisabled();

  await user.click(screen.getByRole("button", { name: /dismiss/i }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
