import type { Account, NetWorthSnapshot, Transaction } from "../types";
import { uid } from "./format";

// Demo data so a first-time user lands on a populated, believable dashboard
// instead of an empty shell. Everything here is fictional.

function isoMonthsAgo(monthsAgo: number, day = 1): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(day);
  return d.toISOString().slice(0, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

export interface SeedData {
  accounts: Account[];
  transactions: Transaction[];
  snapshots: NetWorthSnapshot[];
}

export function createSeedData(): SeedData {
  const created = nowIso();
  const mk = (
    name: string,
    type: Account["type"],
    balance: number,
    institution?: string,
  ): Account => ({
    id: uid("acct"),
    name,
    type,
    balance,
    institution,
    currency: "USD",
    createdAt: created,
    updatedAt: created,
  });

  const checking = mk("Everyday Checking", "checking", 8_450, "Mercury Bank");
  const savings = mk("High-Yield Savings", "savings", 24_300, "Ally");
  const brokerage = mk("Taxable Brokerage", "investment", 61_200, "Vanguard");
  const retirement = mk("401(k)", "retirement", 88_500, "Fidelity");
  const crypto = mk("Crypto Wallet", "crypto", 6_900);
  const home = mk("Condo", "real_estate", 410_000);
  const car = mk("2021 Sedan", "vehicle", 18_500);

  const card = mk("Rewards Card", "credit_card", 2_180, "Chase");
  const mortgage = mk("Mortgage", "mortgage", 308_000, "Wells Fargo");
  const studentLoan = mk("Student Loan", "student_loan", 14_600);

  const accounts: Account[] = [
    checking,
    savings,
    brokerage,
    retirement,
    crypto,
    home,
    car,
    card,
    mortgage,
    studentLoan,
  ];

  const transactions: Transaction[] = [];
  const tx = (
    accountId: string,
    monthsAgo: number,
    day: number,
    amount: number,
    type: Transaction["type"],
    category: string,
    merchant?: string,
  ) => {
    transactions.push({
      id: uid("tx"),
      accountId,
      date: isoMonthsAgo(monthsAgo, day),
      amount,
      type,
      category,
      merchant,
      createdAt: created,
    });
  };

  // Seven months of recurring activity on the checking account.
  for (let m = 6; m >= 0; m--) {
    tx(checking.id, m, 1, 6_500, "income", "Salary", "Acme Corp");
    if (m % 2 === 0) tx(checking.id, m, 12, 900, "income", "Freelance", "Side Project");

    tx(checking.id, m, 3, 1_850, "expense", "Housing", "Mortgage Payment");
    tx(checking.id, m, 5, 320, "expense", "Utilities", "City Power & Water");
    tx(checking.id, m, 6, 95, "expense", "Subscriptions", "Streaming Bundle");
    tx(checking.id, m, 8, 540, "expense", "Groceries", "Whole Foods");
    tx(checking.id, m, 15, 480, "expense", "Groceries", "Trader Joe's");
    tx(checking.id, m, 9, 210, "expense", "Dining", "Restaurants");
    tx(checking.id, m, 18, 165, "expense", "Dining", "Coffee & Lunch");
    tx(checking.id, m, 11, 140, "expense", "Transport", "Gas & Transit");
    tx(checking.id, m, 20, 260, "expense", "Shopping", "Online Retail");
    tx(checking.id, m, 22, 120, "expense", "Health", "Pharmacy");
    tx(checking.id, m, 24, 180, "expense", "Entertainment", "Concert & Movies");
    tx(checking.id, m, 26, 1_200, "transfer", "Savings Transfer", "To Savings");

    // Recurring contributions / debt paydown.
    tx(brokerage.id, m, 2, 1_000, "transfer", "Investment", "Auto-invest");
    tx(studentLoan.id, m, 14, 350, "expense", "Debt Payment", "Student Loan");
    tx(card.id, m, 16, 600, "expense", "Credit Card Payment", "Card Autopay");
  }

  // A handful of larger one-offs.
  tx(checking.id, 4, 19, 2_300, "income", "Bonus", "Q-bonus");
  tx(checking.id, 2, 21, 1_400, "expense", "Travel", "Weekend Trip");
  tx(checking.id, 1, 7, 780, "expense", "Health", "Dental");

  // Monthly net-worth snapshots showing steady growth (~$292k → ~$295k+).
  const snapshots: NetWorthSnapshot[] = [];
  let assets = 595_000;
  let liabilities = 332_000;
  for (let m = 6; m >= 1; m--) {
    assets += 4_200 + Math.round(Math.sin(m) * 600);
    liabilities -= 1_500;
    snapshots.push({
      id: uid("snap"),
      date: isoMonthsAgo(m, 1),
      assets,
      liabilities,
      netWorth: assets - liabilities,
    });
  }

  return { accounts, transactions, snapshots };
}
