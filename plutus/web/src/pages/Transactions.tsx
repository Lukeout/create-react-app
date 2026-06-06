import { useMemo, useState } from "react";
import { useStore } from "../state/StoreContext";
import type { TransactionType } from "../types";
import { formatCurrency, formatDate, todayIso } from "../lib/format";
import { Icon } from "../components/icons";
import { Modal } from "../components/ui";

const COMMON_CATEGORIES = [
  "Salary",
  "Freelance",
  "Bonus",
  "Housing",
  "Groceries",
  "Dining",
  "Transport",
  "Utilities",
  "Subscriptions",
  "Shopping",
  "Health",
  "Entertainment",
  "Travel",
  "Debt Payment",
  "Investment",
  "Savings Transfer",
  "Other",
];

interface TxForm {
  accountId: string;
  date: string;
  amount: string;
  type: TransactionType;
  category: string;
  merchant: string;
}

export function Transactions() {
  const {
    accounts,
    transactions,
    addTransaction,
    deleteTransaction,
    settings,
  } = useStore();
  const currency = settings.currency;

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<TxForm>({
    accountId: accounts[0]?.id ?? "",
    date: todayIso(),
    amount: "",
    type: "expense",
    category: "Groceries",
    merchant: "",
  });

  const acctName = (id: string) => accounts.find((a) => a.id === id)?.name ?? "—";

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return [...transactions]
      .filter((t) => (typeFilter === "all" ? true : t.type === typeFilter))
      .filter(
        (t) =>
          q === "" ||
          t.category.toLowerCase().includes(q) ||
          (t.merchant ?? "").toLowerCase().includes(q) ||
          acctName(t.accountId).toLowerCase().includes(q),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, query, typeFilter, accounts]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    return { income, expense };
  }, [filtered]);

  const save = () => {
    const amount = Math.abs(parseFloat(form.amount) || 0);
    if (!form.accountId || amount === 0) return;
    addTransaction({
      accountId: form.accountId,
      date: form.date,
      amount,
      type: form.type,
      category: form.category.trim() || "Other",
      merchant: form.merchant.trim() || undefined,
    });
    setShowForm(false);
    setForm({ ...form, amount: "", merchant: "" });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Transactions</h1>
          <p>
            <span className="pos num">{formatCurrency(totals.income, currency)}</span> in ·{" "}
            <span className="neg num">{formatCurrency(totals.expense, currency)}</span> out
            <span className="faint"> · {filtered.length} shown</span>
          </p>
        </div>
        <button
          className="btn primary"
          onClick={() => setShowForm(true)}
          disabled={accounts.length === 0}
        >
          <Icon name="plus" /> Add transaction
        </button>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="flex wrap" style={{ gap: 10 }}>
          <input
            placeholder="Search category, merchant, account…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: 2, minWidth: 220 }}
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            style={{ flex: 1, minWidth: 140 }}
          >
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty">No transactions match.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Account</th>
                <th>Type</th>
                <th className="t-right">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="muted">{formatDate(t.date)}</td>
                  <td>
                    {t.category}
                    {t.merchant && <span className="faint"> · {t.merchant}</span>}
                  </td>
                  <td className="muted">{acctName(t.accountId)}</td>
                  <td>
                    <span className={`badge ${t.type}`}>{t.type}</span>
                  </td>
                  <td
                    className={`t-right num ${
                      t.type === "income" ? "pos" : t.type === "expense" ? "neg" : ""
                    }`}
                  >
                    {t.type === "expense" ? "-" : t.type === "income" ? "+" : ""}
                    {formatCurrency(t.amount, currency)}
                  </td>
                  <td className="t-right">
                    <button
                      className="btn ghost sm"
                      aria-label="Delete"
                      onClick={() => deleteTransaction(t.id)}
                    >
                      <Icon name="trash" width={15} height={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <Modal title="Add transaction" onClose={() => setShowForm(false)}>
          <div className="row">
            <div className="field">
              <label>Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as TransactionType })
                }
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
            <div className="field">
              <label>Amount</label>
              <input
                type="number"
                inputMode="decimal"
                autoFocus
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label>Account</label>
              <select
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value })}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label>Category</label>
              <input
                list="tx-categories"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="tx-categories">
                {COMMON_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label>Merchant (optional)</label>
              <input
                value={form.merchant}
                onChange={(e) => setForm({ ...form, merchant: e.target.value })}
              />
            </div>
          </div>
          <div className="flex between mt">
            <span />
            <div className="flex">
              <button className="btn ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="btn primary" onClick={save}>
                Add
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
