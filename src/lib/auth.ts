// Client-side session helpers. Accounts live server-side (see src/lib/accounts.ts
// and /api/auth/*); localStorage only caches "who is logged in" for this browser.
import { useSyncExternalStore } from "react";
import { TRIAL_DAYS, MAX_SHOWCASES, MIN_PRICE, PLATFORM_FEE, type PublicAccount, type Role, type Tier } from "@/lib/account-types";

export type { Role, Tier };
export type User = PublicAccount;
export { TRIAL_DAYS, MAX_SHOWCASES, MIN_PRICE, PLATFORM_FEE };

const KEY = "metaverse_demo_session";
const EVENT = "metaverse-session";

// Cache the parsed user per raw string so useSyncExternalStore gets a stable snapshot.
let cachedRaw: string | null | undefined;
let cachedUser: User | null = null;

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedUser = raw ? (JSON.parse(raw) as User) : null;
  }
  return cachedUser;
}

export function saveUser(user: User) {
  localStorage.setItem(KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(EVENT));
}

export function logout() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

// `undefined` while hydrating (server snapshot), then User | null on the client.
export function useSession(): User | null | undefined {
  return useSyncExternalStore(subscribe, getUser, () => undefined);
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export async function signup(input: { name: string; email: string; password: string; role: Role }) {
  const { account } = await post<{ account: User }>("/api/auth/signup", input);
  saveUser(account);
  return account;
}

export async function login(input: { email: string; password: string }) {
  const { account } = await post<{ account: User }>("/api/auth/login", input);
  saveUser(account);
  return account;
}

export async function updateUser(patch: Partial<Pick<User, "tier" | "cardOnFile" | "status" | "trialStartDate" | "role">>) {
  const user = getUser();
  if (!user) throw new Error("You're not logged in.");
  const { account } = await post<{ account: User }>("/api/auth/update", { email: user.email, patch });
  saveUser(account);
  return account;
}

export async function setTier(tier: Tier) {
  return updateUser({ tier, cardOnFile: true, status: "active" });
}

export async function claimTrial() {
  const user = getUser();
  if (!user) throw new Error("You're not logged in.");
  const { account } = await post<{ account: User }>("/api/auth/claim-trial", { email: user.email });
  saveUser(account);
  return account;
}

export type SellerAccess =
  | { state: "unclaimed" }
  | { state: "trialing"; daysLeft: number; daysUsed: number; endsAt: Date }
  | { state: "active"; tier: Tier }
  | { state: "expired" }
  | { state: "canceled" };

export function getSellerAccess(user: User): SellerAccess {
  if (user.status === "canceled") return { state: "canceled" };
  if (user.cardOnFile && user.tier && user.tier !== "trial") return { state: "active", tier: user.tier };
  if (!user.trialStartDate) return { state: "unclaimed" };
  const start = new Date(user.trialStartDate).getTime();
  const elapsed = (Date.now() - start) / 86_400_000;
  const daysLeft = Math.ceil(TRIAL_DAYS - elapsed);
  if (daysLeft > 0) {
    return { state: "trialing", daysLeft, daysUsed: TRIAL_DAYS - daysLeft, endsAt: new Date(start + TRIAL_DAYS * 86_400_000) };
  }
  // Trial ended with a card on file → rolls onto the Starter plan.
  if (user.cardOnFile) return { state: "active", tier: "starter" };
  return { state: "expired" };
}
