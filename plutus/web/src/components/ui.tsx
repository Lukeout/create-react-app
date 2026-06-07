import type { ReactNode } from "react";
import { Icon } from "./icons";

export function StatCard({
  label,
  value,
  sub,
  delta,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  delta?: { value: number; label?: string };
}) {
  return (
    <div className="card">
      <div className="stat-label">{label}</div>
      <div className="stat-value num">{value}</div>
      {delta && (
        <div className="stat-sub">
          <span className={`delta ${delta.value >= 0 ? "pos" : "neg"}`}>
            <Icon name={delta.value >= 0 ? "up" : "down"} width={14} height={14} />
            {delta.value >= 0 ? "+" : ""}
            {delta.value.toFixed(1)}%
          </span>{" "}
          {delta.label && <span className="faint">{delta.label}</span>}
        </div>
      )}
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="switch" aria-checked={checked} role="switch">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="track" />
      <span className="thumb" />
    </label>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex between" style={{ marginBottom: 18 }}>
          <h3 style={{ fontSize: 17 }}>{title}</h3>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Bar({
  label,
  value,
  max,
  display,
}: {
  label: string;
  value: number;
  max: number;
  display: string;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="bar-row">
      <div style={{ fontWeight: 550 }}>{label}</div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="t-right num muted">{display}</div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
