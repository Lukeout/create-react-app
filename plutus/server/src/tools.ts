// Tool surface for the finance agent. Tools operate over the FinancialContext
// the client sends with each request — the server holds no financial data of
// its own. Everything here is read-only and pure.

export interface CtxAccount {
  id: string;
  name: string;
  type: string;
  balance: number;
  institution?: string;
  archived?: boolean;
}

export interface CtxTransaction {
  id: string;
  accountId: string;
  date: string;
  amount: number;
  type: "income" | "expense" | "transfer";
  category: string;
  merchant?: string;
  note?: string;
}

export interface FinancialContext {
  currency: string;
  accounts: CtxAccount[];
  transactions: CtxTransaction[];
}

const LIABILITY_TYPES = new Set([
  "credit_card",
  "loan",
  "mortgage",
  "student_loan",
  "other_liability",
]);

const isLiability = (type: string) => LIABILITY_TYPES.has(type);
const active = (a: CtxAccount) => !a.archived;

// --- Tool definitions (Anthropic tool-use schema) -----------------------

export const TOOL_DEFINITIONS = [
  {
    name: "get_net_worth",
    description:
      "Get the user's current net worth: total assets, total liabilities, the difference, and a breakdown of totals by account type. Call this before answering any 'how am I doing' / overall-position question.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "list_accounts",
    description:
      "List the user's accounts with name, type, institution, and current balance. Use when the question is about specific accounts or where money is held.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "spending_by_category",
    description:
      "Total expenses grouped by category, highest first. Optionally restrict to a date range (ISO yyyy-mm-dd). Use for 'where is my money going' questions.",
    input_schema: {
      type: "object",
      properties: {
        from: { type: "string", description: "Start date, inclusive (yyyy-mm-dd)." },
        to: { type: "string", description: "End date, inclusive (yyyy-mm-dd)." },
      },
    },
  },
  {
    name: "query_transactions",
    description:
      "Search transactions with optional filters. Returns matching transactions (most recent first, capped) plus a count and summed amount.",
    input_schema: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["income", "expense", "transfer"] },
        category: { type: "string", description: "Exact category match (case-insensitive)." },
        from: { type: "string", description: "Start date, inclusive (yyyy-mm-dd)." },
        to: { type: "string", description: "End date, inclusive (yyyy-mm-dd)." },
        limit: { type: "integer", description: "Max rows to return (default 25)." },
      },
    },
  },
  {
    name: "monthly_cash_flow",
    description:
      "Income, expenses, and net per month for the most recent N months (default 6). Use for trends and savings-rate questions.",
    input_schema: {
      type: "object",
      properties: {
        months: { type: "integer", description: "Number of recent months (default 6)." },
      },
    },
  },
] as const;

// --- Executors -----------------------------------------------------------

type ToolInput = Record<string, unknown>;

export function runTool(
  name: string,
  input: ToolInput,
  ctx: FinancialContext,
): unknown {
  switch (name) {
    case "get_net_worth":
      return getNetWorth(ctx);
    case "list_accounts":
      return listAccounts(ctx);
    case "spending_by_category":
      return spendingByCategory(ctx, input);
    case "query_transactions":
      return queryTransactions(ctx, input);
    case "monthly_cash_flow":
      return monthlyCashFlow(ctx, input);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function getNetWorth(ctx: FinancialContext) {
  let assets = 0;
  let liabilities = 0;
  const byType: Record<string, number> = {};
  for (const a of ctx.accounts) {
    if (!active(a)) continue;
    byType[a.type] = (byType[a.type] ?? 0) + a.balance;
    if (isLiability(a.type)) liabilities += a.balance;
    else assets += a.balance;
  }
  return {
    currency: ctx.currency,
    assets,
    liabilities,
    netWorth: assets - liabilities,
    byType,
  };
}

function listAccounts(ctx: FinancialContext) {
  return {
    currency: ctx.currency,
    accounts: ctx.accounts
      .filter(active)
      .map((a) => ({
        name: a.name,
        type: a.type,
        institution: a.institution ?? null,
        balance: a.balance,
        side: isLiability(a.type) ? "liability" : "asset",
      })),
  };
}

function inRange(date: string, from?: unknown, to?: unknown): boolean {
  if (typeof from === "string" && date < from) return false;
  if (typeof to === "string" && date > to) return false;
  return true;
}

function spendingByCategory(ctx: FinancialContext, input: ToolInput) {
  const totals = new Map<string, { total: number; count: number }>();
  for (const t of ctx.transactions) {
    if (t.type !== "expense") continue;
    if (!inRange(t.date, input.from, input.to)) continue;
    const cur = totals.get(t.category) ?? { total: 0, count: 0 };
    cur.total += t.amount;
    cur.count += 1;
    totals.set(t.category, cur);
  }
  const categories = Array.from(totals, ([category, v]) => ({ category, ...v })).sort(
    (a, b) => b.total - a.total,
  );
  return {
    currency: ctx.currency,
    total: categories.reduce((s, c) => s + c.total, 0),
    categories,
  };
}

function queryTransactions(ctx: FinancialContext, input: ToolInput) {
  const limit = typeof input.limit === "number" ? input.limit : 25;
  const cat =
    typeof input.category === "string" ? input.category.toLowerCase() : null;
  const matches = ctx.transactions
    .filter((t) => (input.type ? t.type === input.type : true))
    .filter((t) => (cat ? t.category.toLowerCase() === cat : true))
    .filter((t) => inRange(t.date, input.from, input.to))
    .sort((a, b) => b.date.localeCompare(a.date));

  const accountName = (id: string) =>
    ctx.accounts.find((a) => a.id === id)?.name ?? "unknown";

  return {
    currency: ctx.currency,
    count: matches.length,
    sum: matches.reduce((s, t) => s + t.amount, 0),
    transactions: matches.slice(0, limit).map((t) => ({
      date: t.date,
      amount: t.amount,
      type: t.type,
      category: t.category,
      merchant: t.merchant ?? null,
      account: accountName(t.accountId),
    })),
  };
}

function monthlyCashFlow(ctx: FinancialContext, input: ToolInput) {
  const months = typeof input.months === "number" ? input.months : 6;
  const byMonth = new Map<string, { income: number; expense: number }>();
  for (const t of ctx.transactions) {
    if (t.type === "transfer") continue;
    const m = t.date.slice(0, 7);
    const entry = byMonth.get(m) ?? { income: 0, expense: 0 };
    if (t.type === "income") entry.income += t.amount;
    else entry.expense += t.amount;
    byMonth.set(m, entry);
  }
  const series = Array.from(byMonth, ([month, v]) => ({
    month,
    income: v.income,
    expense: v.expense,
    net: v.income - v.expense,
  }))
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-months);
  return { currency: ctx.currency, months: series };
}
