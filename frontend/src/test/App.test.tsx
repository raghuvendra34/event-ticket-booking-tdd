import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { authApi } from "../api/client";
import App from "../App";

const mockUser = (role: "USER" | "ADMIN" = "USER") =>
  vi.spyOn(authApi, "me").mockResolvedValue({ id: 1, name: "Ada", email: "ada@example.com", role });

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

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
