import { useState, type FormEvent, type PointerEvent } from "react";
import axios from "axios";
import { authApi } from "../api/client";
import { AuthMascots } from "./AuthMascots";

const extractError = (err: unknown): string => {
  const detail = axios.isAxiosError(err) ? err.response?.data?.detail : null;
  return Array.isArray(detail) ? (detail[0]?.msg ?? "Validation error.") : (detail || "Authentication failed.");
};

/** Minimal split-card auth experience with interactive ticket mascots and password privacy toggle. */
export function AuthPanel({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setField = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return; const r = e.currentTarget.getBoundingClientRect(); if (!r.width || !r.height) return;
    setLook({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await authApi.register(form);
        setIsRegister(false);
        setShowPw(false);
        setForm((f) => ({ ...f, password: "" }));
        setNotice("Account created. Log in to start booking.");
      } else {
        const { access_token } = await authApi.login({ email: form.email, password: form.password });
        localStorage.setItem("token", access_token);
        onAuthenticated();
      }
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full border-b border-[#D8DCE2] bg-transparent py-2 text-sm text-[#161922] outline-none transition placeholder:text-slate-500 focus:border-[#161922]";

  return (
    <section
      onPointerMove={onPointerMove}
      onPointerLeave={() => setLook({ x: 0, y: 0 })}
      className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-[#E6E8EC] bg-white shadow-[0_12px_36px_rgba(16,24,40,0.06)] md:grid-cols-2"
    >
      <AuthMascots look={look} peeking={peeking} avert={showPw} hasError={Boolean(error)} />

      <div className="flex flex-col justify-center p-8 sm:p-12">
        <div className="mb-7 text-center">
          <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#161922] text-sm font-bold text-white">✦</span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#161922]">
            {isRegister ? "Create an account" : "Welcome back!"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isRegister ? "Enter your details to start booking" : "Please enter your details"}
          </p>
        </div>

        {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <label className="block text-xs font-medium text-slate-600">
              Name
              <input required autoComplete="name" value={form.name} onFocus={() => setPeeking(true)} onBlur={() => setPeeking(false)} onChange={(e) => setField("name", e.target.value)} placeholder="Ada Lovelace" className={inputClass} />
            </label>
          )}

          <label className="block text-xs font-medium text-slate-600">
            Email
            <input required type="email" autoComplete="email" value={form.email} onFocus={() => setPeeking(true)} onBlur={() => setPeeking(false)} onChange={(e) => setField("email", e.target.value)} placeholder="you@example.com" className={inputClass} />
          </label>

          <div className="relative">
            <label className="block text-xs font-medium text-slate-600">
              Password
              <input
                required
                type={showPw ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={form.password}
                onFocus={() => setPeeking(true)}
                onBlur={() => setPeeking(false)}
                onChange={(e) => setField("password", e.target.value)}
                placeholder="••••••••"
                className={`${inputClass} pr-9`}
              />
            </label>
            <button
              type="button"
              aria-label={showPw ? "Hide characters" : "Show characters"}
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-0 bottom-2 p-1 text-slate-400 transition hover:text-[#161922]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {showPw ? (
                  <>
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.89 1 12c.73-2.06 2.02-3.87 3.69-5.21" />
                    <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a11.05 11.05 0 0 1-4.16 5.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </>
                ) : (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-full bg-[#161922] py-3 text-sm font-semibold text-white transition hover:bg-[#161922]/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Please wait..." : isRegister ? "Create account" : "Log in"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => { setIsRegister((v) => !v); setShowPw(false); setError(""); setNotice(""); }}
          className="mt-6 text-center text-xs font-medium text-slate-500 transition hover:text-[#161922]"
        >
          {isRegister ? "Have an account? Log in" : "Need an account? Register"}
        </button>
      </div>
    </section>
  );
}
