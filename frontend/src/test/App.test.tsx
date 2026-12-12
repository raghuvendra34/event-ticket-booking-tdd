import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { authApi, bookingsApi, eventsApi } from "../api/client";
import App from "../App";

const mockUser = (role: "USER" | "ADMIN" = "USER") =>
  vi.spyOn(authApi, "me").mockResolvedValue({ id: 1, name: "Ada", email: "ada@example.com", role });

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
  vi.spyOn(eventsApi, "list").mockResolvedValue([]);
});

afterEach(() => vi.useRealTimers());

test("renders Evently heading and login form when logged out", () => {
  const meSpy = vi.spyOn(authApi, "me");
  render(<App />);
  expect(screen.getByRole("heading", { name: /evently/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^log in$/i })).toBeInTheDocument();
  expect(meSpy).not.toHaveBeenCalled();
});

test("restores USER session, hides Admin tab, and logs out cleanly", async () => {
  localStorage.setItem("token", "jwt-123");
  mockUser("USER");
  render(<App />);

  expect(await screen.findByText("Ada")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /discover/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /my bookings/i })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^admin$/i })).not.toBeInTheDocument();

  await userEvent.setup().click(screen.getByRole("button", { name: /log out/i }));
  expect(localStorage.getItem("token")).toBeNull();
  expect(screen.getByRole("button", { name: /^log in$/i })).toBeInTheDocument();
});

test("shows Admin tab for ADMIN users", async () => {
  localStorage.setItem("token", "jwt-admin");
  mockUser("ADMIN");
  render(<App />);
  expect(await screen.findByRole("button", { name: /^admin$/i })).toBeInTheDocument();
});

test("clears invalid token and falls back to login", async () => {
  localStorage.setItem("token", "expired-jwt");
  vi.spyOn(authApi, "me").mockRejectedValue(new Error("401"));
  render(<App />);

  expect(await screen.findByRole("button", { name: /^log in$/i })).toBeInTheDocument();
  await waitFor(() => expect(localStorage.getItem("token")).toBeNull());
});

test("renders Discover events from eventsApi.list and books selected tickets", async () => {
  const user = userEvent.setup();
  localStorage.setItem("token", "jwt-123");
  mockUser("USER");
  vi.spyOn(eventsApi, "list").mockResolvedValue([
    { id: 10, event_code: "EVT-10", name: "React Summit", venue: "Civic Hall", category: "conference", event_time: "2026-06-15T18:00:00Z", price: "49.50", seats_available: 5 },
  ]);
  const bookSpy = vi.spyOn(bookingsApi, "book").mockResolvedValue({
    id: 99, user_id: 1, event_id: 10, tickets: 2, total_price: "99.00", status: "CONFIRMED", created_at: "2026-06-01T12:00:00Z",
  });

  render(<App />);

  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /increase/i }));
  await user.click(screen.getByRole("button", { name: /^book$/i }));
  expect(bookSpy).toHaveBeenCalledWith(10, 2);
});

test("shows booking confirmation with ID, total price, fixed-price note, and refreshes seats", async () => {
  const user = userEvent.setup();
  localStorage.setItem("token", "jwt-123");
  mockUser("USER");
  const listSpy = vi
    .spyOn(eventsApi, "list")
    .mockResolvedValueOnce([
      { id: 10, event_code: "EVT-10", name: "React Summit", venue: "Civic Hall", category: "conference", event_time: "2026-06-15T18:00:00Z", price: "49.50", seats_available: 5 },
    ])
    .mockResolvedValueOnce([
      { id: 10, event_code: "EVT-10", name: "React Summit", venue: "Civic Hall", category: "conference", event_time: "2026-06-15T18:00:00Z", price: "49.50", seats_available: 3 },
    ]);
  vi.spyOn(bookingsApi, "book").mockResolvedValueOnce({
    id: 99, user_id: 1, event_id: 10, tickets: 2, total_price: "99.00", status: "CONFIRMED", created_at: "2026-06-01T12:00:00Z",
  });

  render(<App />);

  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /increase/i }));
  await user.click(screen.getByRole("button", { name: /^book$/i }));

  expect(await screen.findByText(/booking #99/i)).toBeInTheDocument();
  expect(screen.getByText(/\$99\.00/)).toBeInTheDocument();
  expect(screen.getByText(/fixed at booking time/i)).toBeInTheDocument();
  expect(await screen.findByText(/3 seats left/i)).toBeInTheDocument();
  expect(listSpy).toHaveBeenCalledTimes(2);
});
