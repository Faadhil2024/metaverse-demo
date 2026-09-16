// Shared between server (accounts.ts) and client (auth.ts). No Node imports here.
export type Role = "buyer" | "seller";
export type Tier = "trial" | "starter" | "studio" | "gallery" | "archive";

export type Account = {
  name: string;
  email: string;
  password: string; // plaintext — demo only, never treat as secure
  role: Role;
  tier: Tier | null;
  trialStartDate: string | null;
  cardOnFile: boolean;
  status: "active" | "canceled";
  demo?: boolean;
  createdAt: string;
};

export type PublicAccount = Omit<Account, "password">;

export const TRIAL_DAYS = 7;
export const MAX_SHOWCASES = 3;
export const MIN_PRICE = 12;
export const PLATFORM_FEE = 0.08;
