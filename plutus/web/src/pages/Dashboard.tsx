import { useMemo } from "react";
import { useStore } from "../state/StoreContext";
import {
  changeOverSeries,
  groupByType,
  monthlyCashFlow,
  netWorthSeries,
  spendingByCategory,
} from "../lib/finance";
import { formatCurrency, formatDate, humanize, todayIso } from "../lib/format";
import { StatCard, Bar } from "../components/ui";
import { NetWorthChart } from "../components/NetWorthChart";
import { Link } from "../components/router";

export function Dashboard() {
  const { accounts, transactions, snapshots, netWorth, settings } = useStore();
  const currency = settings.currency;

  const series = useMemo(
    () => netWorthSeries(snapshots, netWorth, todayIso()),
    [snapshots, netWorth],
  );
  const change = useMemo(() => changeOverSeries(series), [series]);

  const groups = useMemo(() => groupByType(accounts), [accounts]);
  const flow = useMemo(() => monthlyCashFlow(transactions, 1)[0], [transactions]);

  const thisMonth = todayIso().slice(0, 7);
  const topSpend = useMemo(
    () =>
      spendingByCategory(transactions, { from: `${thisMonth}-01` }).slice(0, 6),
    [transactions, thisMonth],
  );
  const maxSpend = topSpend[0]?.total ?? 0;

  const recent = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    [transactions],
  );
  const acctName = (id: string) =>
    accounts.find((a) => a.id === id)?.name ?? "—";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome back{settings.displayName !== "You" ? `, ${settings.displayName}` : ""}</h1>
          <p>Here's where your money stands today.</p>
        </div>
        <Link to="/agent" className="btn primary">
          Ask the agent
        </Link>
      </div>

      <div className="grid cols-4">
        <StatCard
          label="Net Worth"
          value={formatCurrency(netWorth.netWorth, currency)}
          delta={{ value: change.percent, label: "since first snapshot" }}
        />
        <StatCard label="Assets" value={formatCurrency(netWorth.assets, currency)} />
        <StatCard
          label="Liabilities"
          value={formatCurrency(netWorth.liabilities, currency)}
        />
        <StatCard
          label="Net cash flow (mo.)"
          value={formatCurrency(flow?.net ?? 0, currency, { signed: true })}
          sub={
            flow
              ? `${formatCurrency(flow.income, currency)} in · ${formatCurrency(
                  flow.expense,
                  currency,
                )} out`
              : "No activity yet"
          }
        />
      </div>

      <div className="card pad-lg mt-lg">
        <div className="flex between" style={{ marginBottom: 8 }}>
          <h3 style={{ fontSize: 16 }}>Net worth over time</h3>
          <span className={`delta ${change.absolute >= 0 ? "pos" : "neg"} num`}>
            {formatCurrency(change.absolute, currency, { signed: true })}
          </span>
        </div>
        <NetWorthChart data={series} currency={currency} />
      </div>

      <div className="grid cols-2 mt-lg">
        <div className="card pad-lg">
          <div className="section-title">Asset allocation</div>
          {groups.assets.length === 0 ? (
            <p className="muted">No asset accounts yet.</p>
          ) : (
            groups.assets.map((g) => (
              <Bar
                key={g.type}
                label={humanize(g.type)}
                value={g.total}
                max={netWorth.assets}
                display={formatCurrency(g.total, currency, { compact: true })}
              />
            ))
          )}
        </div>

        <div className="card pad-lg">
          <div className="section-title">Top spending this month</div>
          {topSpend.length === 0 ? (
            <p className="muted">No expenses logged this month.</p>
          ) : (
            topSpend.map((c) => (
              <Bar
                key={c.category}
                label={c.category}
                value={c.total}
                max={maxSpend}
                display={formatCurrency(c.total, currency)}
              />
            ))
          )}
        </div>
      </div>

      <div className="card pad-lg mt-lg">
        <div className="flex between" style={{ marginBottom: 10 }}>
          <div className="section-title" style={{ marginBottom: 0 }}>
            Recent activity
          </div>
          <Link to="/transactions" className="btn ghost sm">
            View all
          </Link>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Account</th>
              <th className="t-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((t) => (
              <tr key={t.id}>
                <td className="muted">{formatDate(t.date)}</td>
                <td>
                  {t.category}
                  {t.merchant && <span className="faint"> · {t.merchant}</span>}
                </td>
                <td className="muted">{acctName(t.accountId)}</td>
                <td
                  className={`t-right num ${
                    t.type === "income" ? "pos" : t.type === "expense" ? "neg" : ""
                  }`}
                >
                  {t.type === "expense" ? "-" : t.type === "income" ? "+" : ""}
                  {formatCurrency(t.amount, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
