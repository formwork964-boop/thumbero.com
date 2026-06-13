import { useSyncExternalStore } from "react";
import { DAILY_FREE, loadCredits, subscribeCredits } from "@/lib/credits-store";

function useBalance() {
  return useSyncExternalStore(
    subscribeCredits,
    () => loadCredits().balance,
    () => DAILY_FREE,
  );
}

export function CreditsBadge({ onClick }: { onClick?: () => void }) {
  const balance = useBalance();
  const low = balance <= 2;
  const empty = balance <= 0;
  const tone = empty
    ? "border-destructive/50 text-destructive"
    : low
      ? "border-amber-500/50 text-amber-300"
      : "border-border/60 text-foreground";
  return (
    <button
      onClick={onClick}
      title={`${balance} of ${DAILY_FREE} daily free credits remaining. Resets every 24h.`}
      className={`glass rounded-lg px-3 py-1.5 text-xs font-semibold border ${tone} flex items-center gap-2 hover:border-primary/40 transition`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${empty ? "bg-destructive" : low ? "bg-amber-400" : "bg-emerald-400"} ${low && !empty ? "animate-pulse" : ""}`} />
      <span>{balance} credits</span>
    </button>
  );
}
