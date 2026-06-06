import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { Link, useHashRoute } from "./router";

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/accounts", label: "Accounts", icon: "accounts" },
  { to: "/transactions", label: "Transactions", icon: "transactions" },
  { to: "/agent", label: "Agent", icon: "agent" },
  { to: "/dividend", label: "Data Dividend", icon: "dividend" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

export function Layout({ children }: { children: ReactNode }) {
  const route = useHashRoute();
  const base = "/" + (route.split("/")[1] ?? "");

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">₽</div>
          <div>
            <div className="brand-name">Plutus</div>
            <div className="brand-tag">your money · your agent</div>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((item) => {
            const active =
              item.to === "/" ? base === "/" : base === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-item ${active ? "active" : ""}`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          Local-first &amp; open source.
          <br />
          Data stays on this device unless you choose to share it.
        </div>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}
