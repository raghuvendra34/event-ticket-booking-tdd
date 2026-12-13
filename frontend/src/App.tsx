import { useCallback, useEffect, useState } from "react";
import { authApi, bookingsApi } from "./api/client";
import { AdminPanel } from "./components/AdminPanel";
import { AuthPanel } from "./components/AuthPanel";
import { EventList } from "./components/EventList";
import { MyBookings } from "./components/MyBookings";
import type { BookingItem, User } from "./types";
import { formatMoney } from "./utils/format";

type Tab = "discover" | "bookings" | "admin";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem("token")));
  const [tab, setTab] = useState<Tab>("discover");
  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [bookError, setBookError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSession = useCallback(async () => {
    if (!localStorage.getItem("token")) return setChecking(false);
    setChecking(true);
    try {
      setUser(await authApi.me());
    } catch {
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => { void loadSession(); }, [loadSession]);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setBooking(null);
    setBookError("");
    setTab("discover");
  };

  const handleBook = async (eventId: number, tickets: number) => {
    setBookError("");
    try {
      setBooking(await bookingsApi.book(eventId, tickets));
    } catch (err) {
      setBooking(null);
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setBookError(detail || "Could not complete booking.");
    } finally {
      setRefreshKey((k) => k + 1);
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "discover", label: "Discover" },
    { id: "bookings", label: "My Bookings" },
    ...(user?.role === "ADMIN" ? [{ id: "admin" as const, label: "Admin" }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#161922]">
      <header className="border-b border-[#E6E8EC] bg-white">
        <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8532A] text-sm font-bold text-white">E</span>
            <h1 className="text-lg font-semibold tracking-tight">Evently</h1>
          </div>

          {user && (
            <nav aria-label="Primary" className="flex items-center gap-1">
              {tabs.map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2 ${
                    tab === id ? "bg-[#161922] text-white" : "text-slate-600 hover:bg-[#F1F3F5] hover:text-[#161922]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          )}

          {user && (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm font-medium text-slate-600 sm:inline">{user.name}</span>
              <button onClick={logout} className="rounded-full border border-[#E6E8EC] px-3.5 py-1.5 text-xs font-medium text-[#161922] hover:bg-[#F1F3F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2">
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {checking ? (
          <p className="text-center text-sm text-slate-500">Loading session...</p>
        ) : !user ? (
          <AuthPanel onAuthenticated={() => void loadSession()} />
        ) : tab === "discover" ? (
          <>
            {bookError && (
              <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                <p>{bookError}</p>
                <button type="button" onClick={() => setBookError("")} className="text-xs font-semibold text-red-800 hover:underline">
                  Dismiss
                </button>
              </div>
            )}
            {booking && (
              <div role="status" aria-live="polite" className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
                <p>Booking #{booking.id} confirmed — {formatMoney(booking.total_price)} paid. Price fixed at booking time.</p>
                <button type="button" onClick={() => setBooking(null)} className="text-xs font-semibold text-emerald-800 hover:underline">
                  Dismiss
                </button>
              </div>
            )}
            <EventList refreshKey={refreshKey} onBook={(id, tickets) => void handleBook(id, tickets)} />
          </>
        ) : tab === "bookings" ? (
          <MyBookings onCancelled={() => setRefreshKey((k) => k + 1)} />
        ) : (
          <AdminPanel onChanged={() => setRefreshKey((k) => k + 1)} />
        )}
      </main>
    </div>
  );
}

export default App;
