const moneyFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const relFmt = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

export const formatMoney = (value: string | number) => moneyFmt.format(Number(value));
export const formatDateTime = (iso: string | Date) => dateFmt.format(new Date(iso));

export const formatRelativeDays = (iso: string): string | null => {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  return days >= 0 ? relFmt.format(days, "day") : null;
};
