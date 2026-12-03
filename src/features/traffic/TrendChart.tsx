import { useEffect, useRef, useState } from "react";
import { SERIES, formatLabel, type Point } from "./chart";

// Page views and visitors over time: one y-axis (both are counts), 2px lines, a legend plus end labels,
// and a crosshair tooltip on hover. Series colours live in chart.ts.

const H = 260;
const fmt = (n: number) => n.toLocaleString("en-NG");

function niceMax(v: number) {
  if (v <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * mag * 4 >= v)! * mag;
  return step * 4;
}

const TrendChart = ({ data, hourly }: { data: Point[]; hourly: boolean }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(320, entry.contentRect.width)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  // On narrow screens the end labels drop their names (the legend carries them) to give the lines room.
  const narrow = width < 560;
  const PAD = { top: 16, right: narrow ? 52 : 124, bottom: 30, left: 44 };
  const innerW = width - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const max = niceMax(Math.max(1, ...data.map((d) => Math.max(d.pageviews, d.visitors))));
  const x = (i: number) => PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, 1, 2, 3, 4].map((t) => (max / 4) * t);
  const labelEvery = Math.max(1, Math.ceil(data.length / (narrow ? 3 : 7)));
  // Show every nth date, plus the last one, skipping any that would sit too close to the last.
  const showLabel = (i: number) =>
    i === data.length - 1 || (i % labelEvery === 0 && data.length - 1 - i >= labelEvery * 0.6);

  const path = (key: "pageviews" | "visitors") =>
    data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");

  // End labels: keep the two values at least 16px apart so they never overlap.
  const last = data[data.length - 1];
  let endY = SERIES.map((s) => y(last ? last[s.key] : 0));
  if (Math.abs(endY[0] - endY[1]) < 16) {
    const mid = (endY[0] + endY[1]) / 2;
    endY = endY[0] <= endY[1] ? [mid - 8, mid + 8] : [mid + 8, mid - 8];
  }

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * innerW;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round((px / innerW) * (data.length - 1)))));
  };

  const hovered = hover !== null ? data[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(x(hover) - 80, 0), width - 170) : 0;

  return (
    <div ref={wrap} className="relative">
      <svg width={width} height={H} role="img" aria-label="Page views and visitors over time">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={PAD.left + innerW} y1={y(t)} y2={y(t)} stroke="#e6e9f0" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#6b7590">{fmt(t)}</text>
          </g>
        ))}
        {data.map((d, i) =>
          showLabel(i) ? (
            <text key={d.label} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="#6b7590">
              {formatLabel(d.label, hourly)}
            </text>
          ) : null,
        )}
        <path d={`${path("pageviews")} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="#1f49d6" opacity={0.08} />
        {SERIES.map((s) => (
          <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {last &&
          SERIES.map((s, i) => (
            <g key={s.key}>
              <circle cx={x(data.length - 1)} cy={y(last[s.key])} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />
              <text x={x(data.length - 1) + 10} y={endY[i] + 4} fontSize={12} fontWeight={600} fill="#0b1530">
                {fmt(last[s.key])}{!narrow && <tspan fill="#6b7590" fontWeight={400}> {s.name.toLowerCase()}</tspan>}
              </text>
            </g>
          ))}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="#b8c2da" strokeWidth={1} />
            {SERIES.map((s) => (
              <circle key={s.key} cx={x(hover)} cy={y(data[hover][s.key])} r={5} fill={s.color} stroke="#fff" strokeWidth={2} />
            ))}
          </g>
        )}
        <rect
          x={PAD.left}
          y={PAD.top}
          width={innerW}
          height={innerH}
          fill="transparent"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        />
      </svg>
      {hovered && (
        <div className="absolute top-2 pointer-events-none rounded-xl bg-white shadow-lg ring-1 ring-black/5 px-3 py-2 text-xs min-w-[160px]" style={{ left: tipLeft }}>
          <p className="font-semibold text-ink-900 mb-1">{formatLabel(hovered.label, hourly)}</p>
          {SERIES.map((s) => (
            <p key={s.key} className="flex items-center justify-between gap-4 text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                {s.name}
              </span>
              <span className="font-semibold text-ink-900">{fmt(hovered[s.key])}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
};

export default TrendChart;
