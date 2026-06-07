import { useMemo } from "react";
import { useStore } from "../state/StoreContext";
import type { DividendCategories, DividendState } from "../types";
import {
  buildDataPackage,
  CATEGORY_DESCRIPTIONS,
  CATEGORY_LABELS,
  estimateMonthlyEarnings,
  MARKETPLACE,
} from "../lib/dividend";
import { formatCurrency, todayIso, uid } from "../lib/format";
import { Switch } from "../components/ui";
import { Icon } from "../components/icons";

const AGE_BANDS = ["", "18–24", "25–34", "35–44", "45–54", "55–64", "65+"];
const REGIONS = ["", "Northeast", "Midwest", "South", "West", "Outside US"];

export function DataDividend() {
  const { dividend, setDividend, accounts, transactions, settings } = useStore();
  const currency = settings.currency;

  const earnings = useMemo(
    () => estimateMonthlyEarnings(dividend.categories),
    [dividend.categories],
  );

  const dataPackage = useMemo(
    () =>
      buildDataPackage(
        dividend.categories,
        accounts,
        transactions,
        dividend.demographics,
      ),
    [dividend.categories, accounts, transactions, dividend.demographics],
  );

  const update = (patch: Partial<DividendState>) =>
    setDividend({ ...dividend, ...patch });

  const toggleEnroll = (enrolled: boolean) => update({ enrolled });

  const toggleCategory = (key: keyof DividendCategories, on: boolean) =>
    update({ categories: { ...dividend.categories, [key]: on } });

  const thisMonth = todayIso().slice(0, 7);
  const alreadyCollected = dividend.lastPayoutDate?.slice(0, 7) === thisMonth;

  const collect = () => {
    if (!dividend.enrolled || earnings.total <= 0 || alreadyCollected) return;
    update({
      balance: +(dividend.balance + earnings.total).toFixed(2),
      lastPayoutDate: todayIso(),
      ledger: [
        {
          id: uid("led"),
          date: todayIso(),
          description: "Monthly data dividend",
          amount: earnings.total,
        },
        ...dividend.ledger,
      ],
    });
  };

  const withdraw = () => {
    if (dividend.balance <= 0) return;
    update({
      ledger: [
        {
          id: uid("led"),
          date: todayIso(),
          description: "Withdrawal to bank",
          amount: -dividend.balance,
        },
        ...dividend.ledger,
      ],
      balance: 0,
    });
  };

  const sharedCount = Object.values(dividend.categories).filter(Boolean).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Data Dividend</h1>
          <p>Plutus is free. If you want, get paid for anonymized, aggregated data.</p>
        </div>
        <div className="flex">
          <span className="muted">{dividend.enrolled ? "Enrolled" : "Not enrolled"}</span>
          <Switch checked={dividend.enrolled} onChange={toggleEnroll} />
        </div>
      </div>

      <div className="banner info">
        <Icon name="shield" />
        <div>
          <strong>You're the seller, not the product.</strong> Nothing here leaves
          your device until you opt in, and even then only as coarse bands and
          percentages — never balances, account numbers, merchants, or individual
          transactions. You can turn any of this off at any time.
        </div>
      </div>

      <div className="grid cols-3">
        <div className="card">
          <div className="stat-label">Est. monthly earnings</div>
          <div className="stat-value num">{formatCurrency(earnings.total, currency)}</div>
          <div className="stat-sub">
            from {sharedCount} shared categor{sharedCount === 1 ? "y" : "ies"}
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Accrued balance</div>
          <div className="stat-value num">{formatCurrency(dividend.balance, currency)}</div>
          <div className="stat-sub">
            <button
              className="btn ghost sm"
              onClick={withdraw}
              disabled={dividend.balance <= 0}
            >
              Withdraw
            </button>
          </div>
        </div>
        <div className="card">
          <div className="stat-label">This month</div>
          <div className="stat-value num">
            {alreadyCollected ? "Collected" : formatCurrency(earnings.total, currency)}
          </div>
          <div className="stat-sub">
            <button
              className="btn primary sm"
              onClick={collect}
              disabled={!dividend.enrolled || earnings.total <= 0 || alreadyCollected}
            >
              {alreadyCollected ? "Already collected" : "Collect now"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid cols-2 mt-lg">
        <div className="card pad-lg">
          <div className="section-title">What you share</div>
          {(Object.keys(CATEGORY_LABELS) as (keyof DividendCategories)[]).map((key) => (
            <div
              key={key}
              className="flex between"
              style={{ padding: "12px 0", borderTop: "1px solid var(--border)", gap: 14 }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{CATEGORY_LABELS[key]}</div>
                <div className="faint" style={{ fontSize: 12.5, marginTop: 2 }}>
                  {CATEGORY_DESCRIPTIONS[key]}
                </div>
              </div>
              <Switch
                checked={dividend.categories[key]}
                disabled={!dividend.enrolled}
                onChange={(on) => toggleCategory(key, on)}
              />
            </div>
          ))}

          {dividend.categories.demographics && (
            <div className="row mt" style={{ gap: 12 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Age band</label>
                <select
                  value={dividend.demographics.ageBand ?? ""}
                  onChange={(e) =>
                    update({
                      demographics: {
                        ...dividend.demographics,
                        ageBand: e.target.value || undefined,
                      },
                    })
                  }
                >
                  {AGE_BANDS.map((b) => (
                    <option key={b} value={b}>
                      {b || "Prefer not to say"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Region</label>
                <select
                  value={dividend.demographics.region ?? ""}
                  onChange={(e) =>
                    update({
                      demographics: {
                        ...dividend.demographics,
                        region: e.target.value || undefined,
                      },
                    })
                  }
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r || "Prefer not to say"}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="card pad-lg">
          <div className="section-title">Exactly what would be shared</div>
          <p className="muted" style={{ marginTop: -6 }}>
            Computed live on your device from the toggles on the left. This is the
            complete payload — nothing else is included.
          </p>
          <pre className="code">{JSON.stringify(dataPackage, null, 2)}</pre>
        </div>
      </div>

      <div className="card pad-lg mt-lg">
        <div className="section-title">Marketplace</div>
        <p className="muted" style={{ marginTop: -6 }}>
          Buyers bid for anonymized data categories. You're paid in proportion to
          what you choose to share.
        </p>
        <table>
          <thead>
            <tr>
              <th>Buyer</th>
              <th>Wants</th>
              <th className="t-right">Your payout / mo.</th>
            </tr>
          </thead>
          <tbody>
            {earnings.perBuyer.map(({ buyer, payout }) => (
              <tr key={buyer.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{buyer.name}</div>
                  <div className="faint" style={{ fontSize: 12 }}>
                    {buyer.kind} · {buyer.description}
                  </div>
                </td>
                <td>
                  <div className="flex wrap" style={{ gap: 5 }}>
                    {buyer.wants.map((w) => (
                      <span
                        key={w}
                        className={`badge ${
                          dividend.categories[w] ? "asset" : ""
                        }`}
                        style={{ fontSize: 11 }}
                      >
                        {CATEGORY_LABELS[w]}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="t-right num" style={{ fontWeight: 600 }}>
                  {formatCurrency(payout, currency)}
                  <div className="faint" style={{ fontSize: 11 }}>
                    of {formatCurrency(buyer.monthlyPayout, currency)} max
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dividend.ledger.length > 0 && (
        <div className="card pad-lg mt-lg">
          <div className="section-title">Earnings ledger</div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th className="t-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {dividend.ledger.map((e) => (
                <tr key={e.id}>
                  <td className="muted">{e.date}</td>
                  <td>{e.description}</td>
                  <td className={`t-right num ${e.amount >= 0 ? "pos" : "neg"}`}>
                    {formatCurrency(e.amount, currency, { signed: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
