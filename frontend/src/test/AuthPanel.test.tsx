import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { authApi } from "../api/client";
import { AuthPanel } from "../components/AuthPanel";

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test("logs in, stores token, and triggers onAuthenticated", async () => {
  const user = userEvent.setup();
  const onAuth = vi.fn();
  const spy = vi.spyOn(authApi, "login").mockResolvedValue({ access_token: "jwt-123" });

  render(<AuthPanel onAuthenticated={onAuth} />);
  await user.type(screen.getByLabelText(/email/i), "ada@example.com");
  await user.type(screen.getByLabelText(/password/i), "secret123");
  await user.click(screen.getByRole("button", { name: /^log in$/i }));

  await waitFor(() => {
    expect(spy).toHaveBeenCalledWith({ email: "ada@example.com", password: "secret123" });
    expect(localStorage.getItem("token")).toBe("jwt-123");
    expect(onAuth).toHaveBeenCalledTimes(1);
  });
});

test("switches to register mode and submits name, email, and password", async () => {
  const user = userEvent.setup();
  const spy = vi.spyOn(authApi, "register").mockResolvedValue({ id: 1, name: "Ada", email: "ada@example.com", role: "USER" });

  render(<AuthPanel onAuthenticated={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: /need an account/i }));
  await user.type(screen.getByLabelText(/name/i), "Ada");
  await user.type(screen.getByLabelText(/email/i), "ada@example.com");
  await user.type(screen.getByLabelText(/password/i), "secret123");
  await user.click(screen.getByRole("button", { name: /^create account$/i }));

  await waitFor(() => expect(spy).toHaveBeenCalledWith({ name: "Ada", email: "ada@example.com", password: "secret123" }));
});

test("displays backend error detail when login fails", async () => {
  const user = userEvent.setup();
  vi.spyOn(authApi, "login").mockRejectedValue({ isAxiosError: true, response: { data: { detail: "Invalid credentials" } } });

  render(<AuthPanel onAuthenticated={vi.fn()} />);
  await user.type(screen.getByLabelText(/email/i), "ada@example.com");
  await user.type(screen.getByLabelText(/password/i), "wrongpass");
  await user.click(screen.getByRole("button", { name: /^log in$/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Invalid credentials");
});
