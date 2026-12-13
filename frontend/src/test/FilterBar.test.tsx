import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { FilterBar } from "../components/FilterBar";

afterEach(() => vi.useRealTimers());

test("renders Upcoming events heading with count and debounces search input", () => {
  vi.useFakeTimers();
  const onChange = vi.fn();

  render(<FilterBar count={6} filters={{}} onChange={onChange} />);

  expect(screen.getByRole("heading", { name: /upcoming events/i })).toBeInTheDocument();
  expect(screen.getByText("6")).toBeInTheDocument();

  const input = screen.getByRole("searchbox", { name: /search events/i });
  fireEvent.change(input, { target: { value: "Re" } });
  fireEvent.change(input, { target: { value: "React" } });

  expect(onChange).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(250); });
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith({ q: "React" });
});

test("opens Filters popover for date/price range, applies filters, and clears them", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();

  render(<FilterBar count={3} filters={{ category: "conference" }} onChange={onChange} />);

  await user.click(screen.getByRole("button", { name: /filters/i }));
  fireEvent.change(screen.getByLabelText(/from date/i), { target: { value: "2026-12-20" } });
  fireEvent.change(screen.getByLabelText(/to date/i), { target: { value: "2027-01-31" } });
  fireEvent.change(screen.getByLabelText(/min price/i), { target: { value: "20" } });
  fireEvent.change(screen.getByLabelText(/max price/i), { target: { value: "100" } });

  await user.click(screen.getByRole("button", { name: /apply/i }));
  expect(onChange).toHaveBeenCalledWith({
    category: "conference",
    start_date: "2026-12-20",
    end_date: "2027-01-31",
    min_price: "20",
    max_price: "100",
  });

  await user.click(screen.getByRole("button", { name: /filters/i }));
  await user.click(screen.getByRole("button", { name: /clear/i }));
  expect(onChange).toHaveBeenLastCalledWith({ category: "conference" });
});
