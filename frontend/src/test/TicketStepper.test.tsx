import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TicketStepper } from "../components/TicketStepper";

test("disables decrement at 1 and increments within available seats", async () => {
  const onChange = vi.fn();
  render(<TicketStepper value={1} max={3} onChange={onChange} />);

  expect(screen.getByRole("button", { name: /decrease/i })).toBeDisabled();
  await userEvent.setup().click(screen.getByRole("button", { name: /increase/i }));
  expect(onChange).toHaveBeenCalledWith(2);
});

test("disables increment when value reaches max seats", () => {
  render(<TicketStepper value={3} max={3} onChange={vi.fn()} />);

  expect(screen.getByRole("button", { name: /increase/i })).toBeDisabled();
  expect(screen.getByRole("button", { name: /decrease/i })).toBeEnabled();
});

test("decrements by 1 when above minimum", async () => {
  const onChange = vi.fn();
  render(<TicketStepper value={2} max={5} onChange={onChange} />);

  await userEvent.setup().click(screen.getByRole("button", { name: /decrease/i }));
  expect(onChange).toHaveBeenCalledWith(1);
});

test("disables both buttons when disabled prop is true", () => {
  render(<TicketStepper value={1} max={5} disabled onChange={vi.fn()} />);

  expect(screen.getByRole("button", { name: /decrease/i })).toBeDisabled();
  expect(screen.getByRole("button", { name: /increase/i })).toBeDisabled();
});
