import { useMemo, useState } from "react";
import { useStore } from "../state/StoreContext";
import type { Account, AccountType } from "../types";
import { groupByType, isLiability } from "../lib/finance";
import { formatCurrency, humanize } from "../lib/format";
import { Icon } from "../components/icons";
import { Modal } from "../components/ui";

const ASSET_TYPES: AccountType[] = [
  "checking",
  "savings",
  "cash",
  "investment",
  "retirement",
  "crypto",
  "real_estate",
  "vehicle",
  "other_asset",
];
const LIABILITY_TYPES: AccountType[] = [
  "credit_card",
  "loan",
  "mortgage",
  "student_loan",
  "other_liability",
];

interface FormState {
  name: string;
  institution: string;
  type: AccountType;
  balance: string;
}

const EMPTY: FormState = {
  name: "",
  institution: "",
  type: "checking",
  balance: "",
};

export function Accounts() {
  const { accounts, addAccount, updateAccount, deleteAccount, netWorth, settings } =
    useStore();
  const currency = settings.currency;
  const [editing, setEditing] = useState<Account | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);

  const groups = useMemo(() => groupByType(accounts), [accounts]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setShowForm(true);
  };
  const openEdit = (a: Account) => {
    setEditing(a);
    setForm({
      name: a.name,
      institution: a.institution ?? "",
      type: a.type,
      balance: String(a.balance),
    });
    setShowForm(true);
  };

  const save = () => {
    const balance = Math.abs(parseFloat(form.balance) || 0);
    const payload = {
      name: form.name.trim() || "Untitled account",
      institution: form.institution.trim() || undefined,
      type: form.type,
      balance,
      currency,
    };
    if (editing) updateAccount(editing.id, payload);
    else addAccount(payload);
    setShowForm(false);
  };

  const renderGroup = (
    title: string,
    list: ReturnType<typeof groupByType>["assets"],
    total: number,
    kind: "asset" | "liability",
  ) => (
    <div className="card pad-lg">
      <div className="flex between" style={{ marginBottom: 14 }}>
        <h3 style={{ fontSize: 16 }}>{title}</h3>
        <span className={`num ${kind === "asset" ? "pos" : "neg"}`} style={{ fontWeight: 700 }}>
          {formatCurrency(total, currency)}
        </span>
      </div>
      {list.length === 0 ? (
        <p className="muted">No {kind} accounts yet.</p>
      ) : (
        list.map((g) => (
          <div key={g.type} style={{ marginBottom: 16 }}>
            <div className="flex between" style={{ marginBottom: 4 }}>
              <span className="faint" style={{ fontSize: 12, fontWeight: 600 }}>
                {humanize(g.type)}
              </span>
            </div>
            {g.accounts.map((a) => (
              <div
                key={a.id}
                className="flex between"
                style={{
                  padding: "10px 0",
                  borderTop: "1px solid var(--border)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{a.name}</div>
                  {a.institution && (
                    <div className="faint" style={{ fontSize: 12 }}>
                      {a.institution}
                    </div>
                  )}
                </div>
                <div className="flex" style={{ gap: 6 }}>
                  <span className="num" style={{ fontWeight: 600 }}>
                    {formatCurrency(a.balance, currency)}
                  </span>
                  <button className="btn ghost sm" onClick={() => openEdit(a)}>
                    Edit
                  </button>
                  <button
                    className="btn ghost sm"
                    aria-label="Delete"
                    onClick={() => deleteAccount(a.id)}
                  >
                    <Icon name="trash" width={15} height={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Accounts</h1>
          <p>
            Net worth:{" "}
            <span className="num" style={{ fontWeight: 700, color: "var(--text)" }}>
              {formatCurrency(netWorth.netWorth, currency)}
            </span>
          </p>
        </div>
        <button className="btn primary" onClick={openNew}>
          <Icon name="plus" /> Add account
        </button>
      </div>

      <div className="grid cols-2">
        {renderGroup("Assets", groups.assets, netWorth.assets, "asset")}
        {renderGroup("Liabilities", groups.liabilities, netWorth.liabilities, "liability")}
      </div>

      {showForm && (
        <Modal
          title={editing ? "Edit account" : "Add account"}
          onClose={() => setShowForm(false)}
        >
          <div className="field">
            <label>Account name</label>
            <input
              value={form.name}
              autoFocus
              placeholder="e.g. Everyday Checking"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Institution (optional)</label>
            <input
              value={form.institution}
              placeholder="e.g. Chase"
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
            />
          </div>
          <div className="row">
            <div className="field">
              <label>Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as AccountType })
                }
              >
                <optgroup label="Assets">
                  {ASSET_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {humanize(t)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Liabilities">
                  {LIABILITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {humanize(t)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="field">
              <label>{isLiability(form.type) ? "Amount owed" : "Balance"}</label>
              <input
                type="number"
                inputMode="decimal"
                value={form.balance}
                placeholder="0"
                onChange={(e) => setForm({ ...form, balance: e.target.value })}
              />
            </div>
          </div>
          <div className="flex between mt">
            {editing ? (
              <button
                className="btn danger"
                onClick={() => {
                  deleteAccount(editing.id);
                  setShowForm(false);
                }}
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex">
              <button className="btn ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="btn primary" onClick={save}>
                Save
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
