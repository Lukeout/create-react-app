import { useRef, useState } from "react";
import type { NetWorthSnapshot } from "../types";
import { formatCurrency, formatMonth } from "../lib/format";

// A dependency-free SVG area chart. Fixed coordinate system scaled to 100%
// width via the viewBox; hover is resolved against the container's pixel rect.

const VB_W = 820;
const VB_H = 260;
const PAD = { top: 18, right: 14, bottom: 26, left: 14 };

export function NetWorthChart({
  data,
  currency,
}: {
  data: NetWorthSnapshot[];
  currency: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  if (data.length < 2) {
    return <div className="empty">Not enough history yet to chart.</div>;
  }

  const values = data.map((d) => d.netWorth);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  // Pad the vertical range so the line doesn't hug the edges.
  const lo = min - span * 0.15;
  const hi = max + span * 0.15;

  const innerW = VB_W - PAD.left - PAD.right;
  const innerH = VB_H - PAD.top - PAD.bottom;

  const x = (i: number) => PAD.left + (i / (data.length - 1)) * innerW;
  const y = (v: number) => PAD.top + innerH - ((v - lo) / (hi - lo)) * innerH;

  const linePts = data.map((d, i) => `${x(i)},${y(d.netWorth)}`);
  const linePath = `M${linePts.join(" L")}`;
  const areaPath = `${linePath} L${x(data.length - 1)},${PAD.top + innerH} L${x(0)},${
    PAD.top + innerH
  } Z`;

  const onMove = (e: React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const frac = (e.clientX - rect.left) / rect.width;
    const idx = Math.round(frac * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, idx)));
  };

  return (
    <div
      className="chart-wrap"
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setHover(null)}
    >
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="none"
        style={{ width: "100%", height: 260, display: "block" }}
      >
        <defs>
          <linearGradient id="nw-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#36d399" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#36d399" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* horizontal gridlines */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={PAD.left}
            x2={VB_W - PAD.right}
            y1={PAD.top + innerH * f}
            y2={PAD.top + innerH * f}
            stroke="#27313f"
            strokeWidth={1}
          />
        ))}

        <path d={areaPath} fill="url(#nw-fill)" />
        <path
          d={linePath}
          fill="none"
          stroke="#36d399"
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
        />

        {hover !== null && (
          <>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="#36435a"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={x(hover)} cy={y(data[hover].netWorth)} r={4.5} fill="#36d399" />
          </>
        )}
      </svg>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 11,
          color: "var(--faint)",
          padding: "0 4px",
          marginTop: -6,
        }}
      >
        <span>{formatMonth(data[0].date)}</span>
        <span>{formatMonth(data[data.length - 1].date)}</span>
      </div>

      {hover !== null && (
        <div
          className="chart-tip"
          style={{ left: `${(hover / (data.length - 1)) * 100}%`, top: 30 }}
        >
          <div style={{ fontWeight: 700 }} className="num">
            {formatCurrency(data[hover].netWorth, currency)}
          </div>
          <div className="faint">{formatMonth(data[hover].date)}</div>
        </div>
      )}
    </div>
  );
}
