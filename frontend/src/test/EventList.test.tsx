import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { eventsApi } from "../api/client";
import { EventList } from "../components/EventList";
import type { EventItem } from "../types";

vi.mock("../api/client", () => ({ eventsApi: { list: vi.fn(), search: vi.fn() } }));

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  event_code: "EVT-101",
  name: "React Summit",
  venue: "Civic Hall",
  category: "conference",
  event_time: "2026-06-15T18:00:00Z",
  price: "49.50",
  seats_available: 12,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
});

afterEach(() => vi.useRealTimers());

test("shows loading state, then renders one EventCard per event from eventsApi.list", async () => {
  vi.mocked(eventsApi.list).mockResolvedValueOnce([
    makeEvent({ id: 1, name: "React Summit" }),
    makeEvent({ id: 2, event_code: "EVT-102", name: "Jazz Night" }),
  ]);

  render(<EventList onBook={vi.fn()} />);

  expect(screen.getByText(/loading/i)).toBeInTheDocument();
  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  expect(screen.getByText("Jazz Night")).toBeInTheDocument();
  expect(screen.getAllByRole("article")).toHaveLength(2);
});

test("shows error with Retry button on failure and re-fetches when clicked", async () => {
  vi.mocked(eventsApi.list)
    .mockRejectedValueOnce(new Error("Network error"))
    .mockResolvedValueOnce([makeEvent()]);

  render(<EventList onBook={vi.fn()} />);

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: /retry/i }));
  expect(await screen.findByText("React Summit")).toBeInTheDocument();
  expect(eventsApi.list).toHaveBeenCalledTimes(2);
});

test("shows empty state when eventsApi.list returns an empty list", async () => {
  vi.mocked(eventsApi.list).mockResolvedValueOnce([]);

  render(<EventList onBook={vi.fn()} />);

  expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
});

test("derives category chips from loaded events, filters via eventsApi.search, and resets on All", async () => {
  const conf = makeEvent({ id: 1, name: "React Summit", category: "conference" });
  const workshop = makeEvent({ id: 2, event_code: "EVT-102", name: "Design Systems", category: "workshop" });
  vi.mocked(eventsApi.list).mockResolvedValueOnce([conf, workshop]).mockResolvedValueOnce([conf, workshop]);
  vi.mocked(eventsApi.search).mockResolvedValueOnce([workshop]);

  render(<EventList onBook={vi.fn()} />);
  expect(await screen.findByText("React Summit")).toBeInTheDocument();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^workshop$/i }));
  expect(eventsApi.search).toHaveBeenCalledWith({ category: "workshop" });
  expect(await screen.findByText("Design Systems")).toBeInTheDocument();
  expect(screen.queryByText("React Summit")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^conference$/i })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^all$/i }));
  expect(eventsApi.list).toHaveBeenCalledTimes(2);
  expect(await screen.findByText("React Summit")).toBeInTheDocument();
});

test("combines FilterBar search and range filters via eventsApi.search", async () => {
  const conf = makeEvent({ id: 1, name: "React Summit", category: "conference", price: "85.00" });
  const jazz = makeEvent({ id: 2, event_code: "EVT-102", name: "Jazz Night", category: "concert", price: "35.00" });
  vi.mocked(eventsApi.list).mockResolvedValueOnce([conf, jazz]);
  vi.mocked(eventsApi.search).mockResolvedValueOnce([jazz]).mockResolvedValueOnce([jazz]);

  render(<EventList onBook={vi.fn()} />);
  expect(await screen.findByText("React Summit")).toBeInTheDocument();

  const user = userEvent.setup();
  await user.type(screen.getByRole("searchbox", { name: /search events/i }), "Jazz");
  await waitFor(() => expect(eventsApi.search).toHaveBeenCalledWith({ q: "Jazz" }));
  await waitFor(() => expect(screen.queryByText("React Summit")).not.toBeInTheDocument());

  await user.click(screen.getByRole("button", { name: /filters/i }));
  await user.type(screen.getByLabelText(/max price/i), "50");
  await user.click(screen.getByRole("button", { name: /apply/i }));
  await waitFor(() => expect(eventsApi.search).toHaveBeenCalledWith({ q: "Jazz", max_price: "50" }));
});
