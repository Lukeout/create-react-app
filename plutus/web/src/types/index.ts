// ---------------------------------------------------------------------------
// Domain model
//
// Everything in Plutus is built on three records: Accounts (what you own and
// owe), Transactions (money moving in and out), and NetWorthSnapshots (a point-
// in-time photo of your balance sheet, used to draw the net-worth curve).
// ---------------------------------------------------------------------------

export type AssetAccountType =
  | "checking"
  | "savings"
  | "cash"
  | "investment"
  | "retirement"
  | "crypto"
  | "real_estate"
  | "vehicle"
  | "other_asset";

export type LiabilityAccountType =
  | "credit_card"
  | "loan"
  | "mortgage"
  | "student_loan"
  | "other_liability";

export type AccountType = AssetAccountType | LiabilityAccountType;

export interface Account {
  id: string;
  name: string;
  institution?: string;
  type: AccountType;
  /**
   * Current balance as a positive number. For liabilities this is the amount
   * owed (also stored positive); net-worth math handles the sign.
   */
  balance: number;
  currency: string;
  notes?: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = "income" | "expense" | "transfer";

export interface Transaction {
  id: string;
  accountId: string;
  date: string; // ISO date (yyyy-mm-dd)
  /** Always a positive magnitude; `type` carries the direction. */
  amount: number;
  type: TransactionType;
  category: string;
  merchant?: string;
  note?: string;
  createdAt: string;
}

export interface NetWorthSnapshot {
  id: string;
  date: string; // ISO date — first of the month for monthly snapshots
  assets: number;
  liabilities: number;
  netWorth: number;
}

// --- Data dividend -------------------------------------------------------

/**
 * Each toggle controls one anonymized, aggregated data category the user may
 * choose to contribute. Nothing here is account-level or personally
 * identifying — see lib/dividend.ts for exactly what each one emits.
 */
export interface DividendCategories {
  netWorthBand: boolean;
  spendingByCategory: boolean;
  incomeBand: boolean;
  investmentAllocation: boolean;
  demographics: boolean;
}

export interface DividendDemographics {
  ageBand?: string;
  region?: string;
}

export interface DividendState {
  enrolled: boolean;
  categories: DividendCategories;
  demographics: DividendDemographics;
  /** Accrued, not-yet-withdrawn earnings in the user's currency. */
  balance: number;
  ledger: DividendLedgerEntry[];
  lastPayoutDate?: string;
}

export interface DividendLedgerEntry {
  id: string;
  date: string;
  description: string;
  amount: number; // positive = earned, negative = withdrawn
}

/** A (mock) buyer in the data marketplace. */
export interface DataBuyer {
  id: string;
  name: string;
  kind: string;
  description: string;
  /** Which categories this buyer pays for. */
  wants: (keyof DividendCategories)[];
  /** Monthly payout, in dollars, if the user shares everything this buyer wants. */
  monthlyPayout: number;
}

// --- Settings ------------------------------------------------------------

export interface Settings {
  currency: string;
  displayName: string;
  /** Whether demo/seed data has been loaded for this profile. */
  seeded: boolean;
}

// --- Agent chat ----------------------------------------------------------

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Names of tools the agent invoked while answering (for transparency). */
  tools?: string[];
  createdAt: string;
  pending?: boolean;
  error?: boolean;
}
