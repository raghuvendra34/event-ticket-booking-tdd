import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { eventsApi } from "../api/client";
import { AdminPanel } from "../components/AdminPanel";
import type { EventItem } from "../types";

vi.mock("../api/client", () => ({
  eventsApi: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}));

const baseEvent: EventItem = {
  id: 1,
  event_code: "EVT-101",
  name: "React Summit",
  venue: "Civic Hall",
  category: "conference",
  event_time: "2027-01-15T18:00:00Z",
  price: "85.00",
  seats_available: 10,
};

beforeEach(() => vi.clearAllMocks());

test("creates a new event and appends it to the admin list", async () => {
  const created: EventItem = {
    id: 2,
    event_code: "CON-202",
    name: "Jazz Gala",
    venue: "Grand Arena",
    category: "concert",
    event_time: new Date("2027-03-10T18:00").toISOString(),
    price: "45.00",
    seats_available: 50,
  };
  const onChanged = vi.fn();
  vi.mocked(eventsApi.list).mockResolvedValueOnce([baseEvent]);
  vi.mocked(eventsApi.create).mockResolvedValueOnce(created);

  render(<AdminPanel onChanged={onChanged} />);
  expect(await screen.findByText("React Summit")).toBeInTheDocument();

  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/event code/i), "CON-202");
  await user.type(screen.getByLabelText(/^name$/i), "Jazz Gala");
  await user.type(screen.getByLabelText(/venue/i), "Grand Arena");
  await user.type(screen.getByLabelText(/category/i), "concert");
  fireEvent.change(screen.getByLabelText(/date & time/i), { target: { value: "2027-03-10T18:00" } });
  await user.type(screen.getByLabelText(/price/i), "45.00");
  await user.type(screen.getByLabelText(/seats available/i), "50");
  await user.click(screen.getByRole("button", { name: /create event/i }));

  expect(eventsApi.create).toHaveBeenCalledWith({
    event_code: "CON-202",
    name: "Jazz Gala",
    venue: "Grand Arena",
    category: "concert",
    event_time: new Date("2027-03-10T18:00").toISOString(),
    price: "45.00",
    seats_available: 50,
  });
  expect(await screen.findByText("Jazz Gala")).toBeInTheDocument();
  expect(onChanged).toHaveBeenCalledTimes(1);
});

test("updates an event, adds strict integer seats, and deletes an event", async () => {
  const updated = { ...baseEvent, name: "React Summit Pro" };
  const withSeats = { ...updated, seats_available: 35 };
  vi.mocked(eventsApi.list).mockResolvedValueOnce([baseEvent]);
  vi.mocked(eventsApi.update).mockResolvedValueOnce(updated);
  vi.mocked(eventsApi.addSeats).mockResolvedValueOnce(withSeats);
  vi.mocked(eventsApi.remove).mockResolvedValueOnce({} as never);

  render(<AdminPanel />);
  expect(await screen.findByText("React Summit")).toBeInTheDocument();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^edit$/i }));
  const nameInput = screen.getByLabelText(/^name$/i);
  await user.clear(nameInput);
  await user.type(nameInput, "React Summit Pro");
  await user.click(screen.getByRole("button", { name: /save changes/i }));

  expect(eventsApi.update).toHaveBeenCalledWith(1, expect.objectContaining({ name: "React Summit Pro" }));
  expect(await screen.findByText("React Summit Pro")).toBeInTheDocument();

  await user.type(screen.getByLabelText(/add seats for react summit pro/i), "25");
  await user.click(screen.getByRole("button", { name: /\+ add seats/i }));
  expect(eventsApi.addSeats).toHaveBeenCalledWith(1, 25);
  expect(await screen.findByText("35 seats")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^delete$/i }));
  expect(eventsApi.remove).toHaveBeenCalledWith(1);
  expect(screen.queryByText("React Summit Pro")).not.toBeInTheDocument();
});

test("displays backend duplicate event_code error clearly", async () => {
  vi.mocked(eventsApi.list).mockResolvedValueOnce([baseEvent]);
  vi.mocked(eventsApi.create).mockRejectedValueOnce({
    response: { data: { detail: "Event code EVT-101 already exists" } },
  });

  render(<AdminPanel />);
  await screen.findByText("React Summit");

  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/event code/i), "EVT-101");
  await user.type(screen.getByLabelText(/^name$/i), "Duplicate");
  await user.type(screen.getByLabelText(/venue/i), "Hall B");
  await user.type(screen.getByLabelText(/category/i), "sports");
  fireEvent.change(screen.getByLabelText(/date & time/i), { target: { value: "2027-04-01T10:00" } });
  await user.type(screen.getByLabelText(/price/i), "20");
  await user.type(screen.getByLabelText(/seats available/i), "10");
  await user.click(screen.getByRole("button", { name: /create event/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Event code EVT-101 already exists");
});
