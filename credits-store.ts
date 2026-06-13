// Local credits store with daily auto-refill.
// 1 credit = 1 thumbnail. Browser-only.

const KEY = "thumbero.credits.v1";
const EVT = "thumbero:credits";

export const DAILY_FREE = 10;
export const MAX_FREE_CAP = 10; // daily quota does not stack
export const COST_PER_THUMBNAIL = 1;

type State = {
  balance: number;
  lastRefill: string; // YYYY-MM-DD (UTC)
  purchased: number; // reserved for future Stripe top-ups
};

function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultState(): State {
  return { balance: DAILY_FREE, lastRefill: todayUTC(), purchased: 0 };
}

let cache: State = defaultState();
let loaded = false;

function read(): State {
  if (!isBrowser()) return defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw) as State;
    if (typeof s.balance !== "number") return defaultState();
    return { balance: s.balance, lastRefill: s.lastRefill || todayUTC(), purchased: s.purchased || 0 };
  } catch {
    return defaultState();
  }
}

function refillIfNeeded(s: State): State {
  const today = todayUTC();
  if (s.lastRefill === today) return s;
  // Refill daily free quota (does not stack, but preserves any purchased credits above the cap).
  const newFree = Math.max(s.balance, Math.min(MAX_FREE_CAP, DAILY_FREE));
  return { ...s, balance: newFree, lastRefill: today };
}

function write(s: State) {
  cache = s;
  loaded = true;
  if (!isBrowser()) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new CustomEvent(EVT));
  } catch (e) {
    console.warn("[credits] save failed", e);
  }
}

function ensureLoaded() {
  if (!loaded) {
    cache = refillIfNeeded(read());
    loaded = true;
    if (isBrowser()) {
      // Persist refill if it happened
      const stored = read();
      if (stored.lastRefill !== cache.lastRefill || stored.balance !== cache.balance) {
        write(cache);
      }
    }
  }
}

export function loadCredits(): State {
  ensureLoaded();
  return cache;
}

export function getBalance(): number {
  ensureLoaded();
  return cache.balance;
}

export function subscribeCredits(cb: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => {
    cache = refillIfNeeded(read());
    loaded = true;
    cb();
  };
  window.addEventListener(EVT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function canAfford(n: number): boolean {
  return getBalance() >= n;
}

/** Atomically deduct credits. Returns true if charged, false if insufficient. */
export function consumeCredits(n: number): boolean {
  ensureLoaded();
  const s = refillIfNeeded(cache);
  if (s.balance < n) {
    if (s !== cache) write(s);
    return false;
  }
  write({ ...s, balance: s.balance - n });
  return true;
}

/** Refund credits (e.g. on generation error). Caps to a reasonable ceiling. */
export function refundCredits(n: number) {
  ensureLoaded();
  const s = refillIfNeeded(cache);
  write({ ...s, balance: Math.min(s.balance + n, 999) });
}
