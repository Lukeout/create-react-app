import { useEffect, useState } from "react";
import { useStore } from "../state/StoreContext";

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR"];

type AgentStatus = "checking" | "enabled" | "disabled" | "offline";

export function Settings() {
  const {
    settings,
    updateSettings,
    resetDemoData,
    eraseEverything,
    accounts,
    transactions,
    snapshots,
    dividend,
  } = useStore();

  const [status, setStatus] = useState<AgentStatus>("checking");

  useEffect(() => {
    let alive = true;
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { enabled: boolean }) => {
        if (alive) setStatus(d.enabled ? "enabled" : "disabled");
      })
      .catch(() => alive && setStatus("offline"));
    return () => {
      alive = false;
    };
  }, []);

  const exportData = () => {
    const blob = new Blob(
      [JSON.stringify({ accounts, transactions, snapshots, dividend, settings }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `plutus-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusText: Record<AgentStatus, string> = {
    checking: "Checking…",
    enabled: "Connected — the agent is ready.",
    disabled: "Server is up but no ANTHROPIC_API_KEY is set.",
    offline: "Agent server not running (start it with npm run dev:server).",
  };
  const statusClass: Record<AgentStatus, string> = {
    checking: "muted",
    enabled: "pos",
    disabled: "",
    offline: "neg",
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Profile, the AI agent, and your data.</p>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card pad-lg">
          <div className="section-title">Profile</div>
          <div className="field">
            <label>Display name</label>
            <input
              value={settings.displayName}
              onChange={(e) => updateSettings({ displayName: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Currency</label>
            <select
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value })}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card pad-lg">
          <div className="section-title">AI agent</div>
          <p>
            Status: <span className={statusClass[status]}>{statusText[status]}</span>
          </p>
          <p className="muted" style={{ fontSize: 13 }}>
            The agent runs in <span className="code" style={{ padding: "1px 6px" }}>server/</span>{" "}
            and holds the API key — the browser never sees it. Copy{" "}
            <span className="code" style={{ padding: "1px 6px" }}>.env.example</span> to{" "}
            <span className="code" style={{ padding: "1px 6px" }}>server/.env</span>, add your
            key, and restart.
          </p>
        </div>
      </div>

      <div className="card pad-lg mt-lg">
        <div className="section-title">Your data</div>
        <p className="muted" style={{ marginTop: -6 }}>
          Everything is stored locally in this browser. Export a backup, reload the
          demo dataset, or wipe it entirely.
        </p>
        <div className="flex wrap mt">
          <button className="btn" onClick={exportData}>
            Export JSON
          </button>
          <button className="btn" onClick={resetDemoData}>
            Reset demo data
          </button>
          <button
            className="btn danger"
            onClick={() => {
              if (confirm("Erase all Plutus data on this device? This can't be undone."))
                eraseEverything();
            }}
          >
            Erase everything
          </button>
        </div>
      </div>

      <div className="card pad-lg mt-lg">
        <div className="section-title">About</div>
        <p className="muted" style={{ marginTop: -6 }}>
          Plutus is free and open source under the MIT license — a personal-finance
          agent you can self-host, audit, and extend. Net-worth tracking and
          transactions work entirely offline; the agent and the data dividend are
          opt-in.
        </p>
      </div>
    </>
  );
}
