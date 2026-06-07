import type {
  Account,
  DataBuyer,
  DividendCategories,
  DividendDemographics,
  Transaction,
} from "../types";
import { computeNetWorth, isLiability, spendingByCategory } from "./finance";

// ---------------------------------------------------------------------------
// The data dividend.
//
// The deal Plutus offers: the app is free, and if you *opt in*, you can earn a
// share of revenue by contributing anonymized, aggregated slices of your
// finances to a marketplace of buyers (researchers, lenders, retailers).
//
// Two principles, enforced in code here:
//   1. Aggregation, never raw records. We share bands and percentages — never
//      balances, account numbers, merchants, or individual transactions.
//   2. Full transparency. `buildDataPackage` produces the exact object that
//      would be shared, so the UI can show users their data before they share.
// ---------------------------------------------------------------------------

export const MARKETPLACE: DataBuyer[] = [
  {
    id: "buyer_macro",
    name: "Helios Macro Research",
    kind: "Economic research",
    description:
      "Studies aggregate consumer balance sheets to forecast spending trends. Buys coarse net-worth and income bands.",
    wants: ["netWorthBand", "incomeBand"],
    monthlyPayout: 1.4,
  },
  {
    id: "buyer_retail",
    name: "Northwind Retail Index",
    kind: "Retail analytics",
    description:
      "Tracks how spending shifts across categories. Buys your category mix as percentages — no merchants, no amounts.",
    wants: ["spendingByCategory"],
    monthlyPayout: 2.1,
  },
  {
    id: "buyer_wealth",
    name: "Lumen Wealth Insights",
    kind: "Asset-management research",
    description:
      "Benchmarks how households allocate across asset classes. Buys your portfolio mix as percentages.",
    wants: ["investmentAllocation", "netWorthBand"],
    monthlyPayout: 2.6,
  },
  {
    id: "buyer_demo",
    name: "Atlas Demographic Panel",
    kind: "Survey panel",
    description:
      "Pays a premium for coarse demographic context (age band, region) attached to financial bands.",
    wants: ["demographics", "incomeBand", "spendingByCategory"],
    monthlyPayout: 3.2,
  },
];

// --- Banding helpers -----------------------------------------------------

function band(value: number, edges: number[], labels: string[]): string {
  for (let i = 0; i < edges.length; i++) {
    if (value < edges[i]) return labels[i];
  }
  return labels[labels.length - 1];
}

export function netWorthBand(value: number): string {
  if (value < 0) return "negative";
  return band(
    value,
    [10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000],
    ["$0–10k", "$10k–50k", "$50k–100k", "$100k–250k", "$250k–500k", "$500k–1M", "$1M+"],
  );
}

export function incomeBand(annual: number): string {
  return band(
    annual,
    [25_000, 50_000, 75_000, 100_000, 150_000, 250_000],
    ["<$25k", "$25k–50k", "$50k–75k", "$75k–100k", "$100k–150k", "$150k–250k", "$250k+"],
  );
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Estimate annualized income from the most recent ~3 months of income txns. */
function estimateAnnualIncome(transactions: Transaction[]): number {
  const income = transactions.filter((t) => t.type === "income");
  if (income.length === 0) return 0;
  const months = new Set(income.map((t) => t.date.slice(0, 7)));
  const total = income.reduce((s, t) => s + t.amount, 0);
  const monthCount = Math.max(months.size, 1);
  return (total / monthCount) * 12;
}

// --- The shared package --------------------------------------------------

export interface DataPackage {
  schema: "plutus.dividend.v1";
  generatedAt: string;
  fields: Record<string, unknown>;
}

/**
 * Build the anonymized package for the given consent. Only categories the user
 * has toggled on are included. The result is intentionally coarse.
 */
export function buildDataPackage(
  categories: DividendCategories,
  accounts: Account[],
  transactions: Transaction[],
  demographics: DividendDemographics,
): DataPackage {
  const fields: Record<string, unknown> = {};

  if (categories.netWorthBand) {
    fields.netWorthBand = netWorthBand(computeNetWorth(accounts).netWorth);
  }

  if (categories.incomeBand) {
    fields.incomeBand = incomeBand(estimateAnnualIncome(transactions));
  }

  if (categories.spendingByCategory) {
    const spend = spendingByCategory(transactions);
    const total = spend.reduce((s, c) => s + c.total, 0) || 1;
    fields.spendingMix = spend
      .map((c) => ({
        category: c.category,
        percent: roundTo((c.total / total) * 100, 5),
      }))
      .filter((c) => c.percent > 0);
  }

  if (categories.investmentAllocation) {
    const assetTotals = new Map<string, number>();
    let total = 0;
    for (const a of accounts) {
      if (a.archived || isLiability(a.type)) continue;
      assetTotals.set(a.type, (assetTotals.get(a.type) ?? 0) + a.balance);
      total += a.balance;
    }
    total = total || 1;
    fields.assetAllocation = Array.from(assetTotals, ([type, amt]) => ({
      assetClass: type,
      percent: roundTo((amt / total) * 100, 5),
    })).filter((a) => a.percent > 0);
  }

  if (categories.demographics) {
    fields.demographics = {
      ageBand: demographics.ageBand ?? null,
      region: demographics.region ?? null,
    };
  }

  return {
    schema: "plutus.dividend.v1",
    generatedAt: new Date().toISOString(),
    fields,
  };
}

/**
 * Estimated monthly earnings. A buyer pays in proportion to how many of the
 * categories it wants the user is actually sharing.
 */
export function estimateMonthlyEarnings(categories: DividendCategories): {
  total: number;
  perBuyer: { buyer: DataBuyer; payout: number }[];
} {
  const perBuyer = MARKETPLACE.map((buyer) => {
    const shared = buyer.wants.filter((w) => categories[w]).length;
    const fraction = shared / buyer.wants.length;
    return { buyer, payout: +(buyer.monthlyPayout * fraction).toFixed(2) };
  });
  const total = +perBuyer.reduce((s, b) => s + b.payout, 0).toFixed(2);
  return { total, perBuyer };
}

export const CATEGORY_LABELS: Record<keyof DividendCategories, string> = {
  netWorthBand: "Net-worth band",
  spendingByCategory: "Spending category mix",
  incomeBand: "Income band",
  investmentAllocation: "Asset allocation",
  demographics: "Demographics (age band, region)",
};

export const CATEGORY_DESCRIPTIONS: Record<keyof DividendCategories, string> = {
  netWorthBand: "A coarse bucket like “$50k–100k”. Never your actual balance.",
  spendingByCategory:
    "How your spending splits across categories, as rounded percentages. No amounts, merchants, or dates.",
  incomeBand: "A coarse income bucket, estimated from recurring income.",
  investmentAllocation:
    "Your asset mix (e.g. 60% investment, 30% cash) as rounded percentages.",
  demographics: "Optional age band and region you enter yourself.",
};
