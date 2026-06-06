import type {
  Account,
  AccountType,
  LiabilityAccountType,
  NetWorthSnapshot,
  Transaction,
} from "../types";

const LIABILITY_TYPES: ReadonlySet<AccountType> = new Set<LiabilityAccountType>(
  ["credit_card", "loan", "mortgage", "student_loan", "other_liability"],
);

export function isLiability(type: AccountType): boolean {
  return LIABILITY_TYPES.has(type);
}

export interface NetWorth {
  assets: number;
  liabilities: number;
  netWorth: number;
}

export function computeNetWorth(accounts: Account[]): NetWorth {
  let assets = 0;
  let liabilities = 0;
  for (const acct of accounts) {
    if (acct.archived) continue;
    if (isLiability(acct.type)) liabilities += acct.balance;
    else assets += acct.balance;
  }
  return { assets, liabilities, netWorth: assets - liabilities };
}

export interface TypeGroup {
  type: AccountType;
  total: number;
  accounts: Account[];
}

export function groupByType(accounts: Account[]): {
  assets: TypeGroup[];
  liabilities: TypeGroup[];
} {
  const map = new Map<AccountType, Account[]>();
  for (const acct of accounts) {
    if (acct.archived) continue;
    const list = map.get(acct.type) ?? [];
    list.push(acct);
    map.set(acct.type, list);
  }
  const assets: TypeGroup[] = [];
  const liabilities: TypeGroup[] = [];
  for (const [type, list] of map) {
    const group: TypeGroup = {
      type,
      total: list.reduce((s, a) => s + a.balance, 0),
      accounts: list,
    };
    (isLiability(type) ? liabilities : assets).push(group);
  }
  const byTotal = (a: TypeGroup, b: TypeGroup) => b.total - a.total;
  return { assets: assets.sort(byTotal), liabilities: liabilities.sort(byTotal) };
}

export interface CategorySpend {
  category: string;
  total: number;
  count: number;
}

export function spendingByCategory(
  transactions: Transaction[],
  range?: { from?: string; to?: string },
): CategorySpend[] {
  const totals = new Map<string, { total: number; count: number }>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (range?.from && tx.date < range.from) continue;
    if (range?.to && tx.date > range.to) continue;
    const cur = totals.get(tx.category) ?? { total: 0, count: 0 };
    cur.total += tx.amount;
    cur.count += 1;
    totals.set(tx.category, cur);
  }
  return Array.from(totals, ([category, v]) => ({ category, ...v })).sort(
    (a, b) => b.total - a.total,
  );
}

export interface MonthlyFlow {
  month: string; // yyyy-mm
  income: number;
  expense: number;
  net: number;
}

export function monthlyCashFlow(
  transactions: Transaction[],
  months = 6,
): MonthlyFlow[] {
  const byMonth = new Map<string, MonthlyFlow>();
  for (const tx of transactions) {
    if (tx.type === "transfer") continue;
    const month = tx.date.slice(0, 7);
    const entry =
      byMonth.get(month) ?? { month, income: 0, expense: 0, net: 0 };
    if (tx.type === "income") entry.income += tx.amount;
    else entry.expense += tx.amount;
    entry.net = entry.income - entry.expense;
    byMonth.set(month, entry);
  }
  return Array.from(byMonth.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-months);
}

/**
 * The net-worth curve: historical snapshots, with today's live figure appended
 * so the chart always ends at the current balance sheet.
 */
export function netWorthSeries(
  snapshots: NetWorthSnapshot[],
  current: NetWorth,
  currentDate: string,
): NetWorthSnapshot[] {
  const series = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const live: NetWorthSnapshot = {
    id: "live",
    date: currentDate,
    assets: current.assets,
    liabilities: current.liabilities,
    netWorth: current.netWorth,
  };
  // Replace a same-month trailing snapshot rather than duplicate it.
  if (series.length && series[series.length - 1].date.slice(0, 7) === currentDate.slice(0, 7)) {
    series[series.length - 1] = live;
  } else {
    series.push(live);
  }
  return series;
}

/** Percentage change between the first and last point of a series. */
export function changeOverSeries(series: NetWorthSnapshot[]): {
  absolute: number;
  percent: number;
} {
  if (series.length < 2) return { absolute: 0, percent: 0 };
  const first = series[0].netWorth;
  const last = series[series.length - 1].netWorth;
  const absolute = last - first;
  const percent = first !== 0 ? (absolute / Math.abs(first)) * 100 : 0;
  return { absolute, percent };
}
