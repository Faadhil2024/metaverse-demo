import { readCollection, writeCollection } from "@/lib/store";
import type { Account, PublicAccount, Role, Tier } from "@/lib/account-types";

export type { Account, PublicAccount, Role, Tier };

export function toPublic(account: Account): PublicAccount {
  const { password: _password, ...rest } = account;
  void _password;
  return rest;
}

export async function listAccounts() {
  return readCollection<Account>("accounts");
}

export async function findAccount(email: string) {
  const key = email.trim().toLowerCase();
  return (await listAccounts()).find((a) => a.email.toLowerCase() === key) ?? null;
}

export async function createAccount(input: { name: string; email: string; password: string; role: Role }) {
  const accounts = await readCollection<Account>("accounts");
  const email = input.email.trim().toLowerCase();
  if (accounts.some((a) => a.email.toLowerCase() === email)) return null;
  const now = new Date().toISOString();
  const account: Account = {
    name: input.name.trim(),
    email,
    password: input.password,
    role: input.role,
    // Sellers start "unclaimed": the 7-day trial only begins once they claim it
    // on the pricing page and add a card.
    tier: null,
    trialStartDate: null,
    cardOnFile: false,
    status: "active",
    createdAt: now,
  };
  await writeCollection("accounts", [...accounts, account]);
  return account;
}

export async function updateAccount(
  email: string,
  patch: Partial<Pick<Account, "role" | "tier" | "trialStartDate" | "cardOnFile" | "status" | "name">>,
) {
  const accounts = await readCollection<Account>("accounts");
  const key = email.trim().toLowerCase();
  const index = accounts.findIndex((a) => a.email.toLowerCase() === key);
  if (index === -1) return null;
  const updated: Account = { ...accounts[index], ...patch };
  accounts[index] = updated;
  await writeCollection("accounts", accounts);
  return updated;
}
