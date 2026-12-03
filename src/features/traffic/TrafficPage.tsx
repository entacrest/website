import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import api from "@/config/api_config";
import TrendChart from "./TrendChart";
import { SERIES, formatLabel, type Point } from "./chart";

// Website traffic dashboard. Not linked anywhere and kept out of search results; the backend can
// require ?key=... (SITE_ANALYTICS_KEY) if the link should be private.

type Totals = { pageviews: number; visitors: number; sessions: number; pages_per_session: number };
type Summary = {
  range: string;
  start: string;
  end: string;
  granularity: "hour" | "day";
  totals: Totals & { live_visitors: number };
  previous: Totals;
  series: Point[];
  top_pages: { path: string; pageviews: number; visitors: number }[];
  referrers: { source: string; visitors: number }[];
  campaigns: { source: string; campaign: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  leads: { scoping_calls: number; buildflex_applications: number; contact_messages: number; voucher_claims: number };
};

const RANGES = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];
const PERIOD_WORD: Record<string, string> = { today: "yesterday", "7d": "previous 7 days", "30d": "previous 30 days", "90d": "previous 90 days" };
const fmt = (n: number) => n.toLocaleString("en-NG");

const Change = ({ now, before, period }: { now: number; before: number; period: string }) => {
  if (!before) return <p className="text-xs text-slate-400 mt-2">No data for the {period}</p>;
  const pct = Math.round(((now - before) / before) * 100);
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  return (
    <p className="text-xs text-slate-500 mt-2 inline-flex items-center gap-1">
      <Icon size={14} aria-hidden /> {pct > 0 ? "+" : ""}{pct}% vs {period}
    </p>
  );
};

const Tile = ({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) => (
  <div className="rounded-2xl bg-white ring-1 ring-mist-200 p-5">
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
    <p className="text-3xl font-bold text-ink-900 mt-2 tabular-nums">{value}</p>
    {children}
  </div>
);

// Ranked list: one hue (brand blue), thin bars from a shared baseline, value at the tip.
const BarList = ({ title, rows, unit }: { title: string; rows: { name: string; value: number }[]; unit: string }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="rounded-2xl bg-white ring-1 ring-mist-200 p-5">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-bold text-ink-900">{title}</h2>
        <span className="text-xs text-slate-400">{unit}</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400 py-6 text-center">Nothing recorded yet</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="flex justify-between gap-3 text-sm mb-1">
                <span className="text-slate-700 truncate" title={r.name}>{r.name}</span>
                <span className="font-semibold text-ink-900 tabular-nums">{fmt(r.value)}</span>
              </div>
              <div className="h-2 rounded-full bg-mist-100">
                <div className="h-2 rounded-full bg-brand-600" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const TrafficPage = () => {
  const [params, setParams] = useSearchParams();
  const range = RANGES.some((r) => r.value === params.get("range")) ? params.get("range")! : "7d";
  const key = params.get("key") || "";
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Keep the dashboard out of search engines.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    const title = document.title;
    document.title = "Traffic · Entacrest";
    return () => {
      meta.remove();
      document.title = title;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get("/entacrest/analytics/summary/", { params: { range, ...(key ? { key } : {}) } })
      .then((resp) => !cancelled && setData(resp.data.data))
      .catch((err) => !cancelled && setError(err?.response?.data?.message || "Couldn't load traffic data. Try again shortly."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [range, key]);

  const setRange = (value: string) => {
    const next = new URLSearchParams(params);
    next.set("range", value);
    setParams(next, { replace: true });
  };

  const period = PERIOD_WORD[range];
  const hourly = data?.granularity === "hour";

  return (
    <main className="bg-mist-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-5 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-brand-600 font-semibold text-sm uppercase tracking-widest mb-2">entacrest.com</p>
            <h1 className="text-3xl md:text-4xl font-bold text-ink-900">Website traffic</h1>
            {data && (
              <p className="text-slate-500 mt-2 text-sm">
                {formatLabel(data.start, false)} – {formatLabel(data.end, false)} · Lagos time
              </p>
            )}
          </div>
          <div role="group" aria-label="Date range" className="flex gap-1 bg-white ring-1 ring-mist-200 rounded-full p-1 self-start md:self-auto overflow-x-auto">
            {RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                aria-pressed={range === r.value}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                  range === r.value ? "bg-ink-900 text-white" : "text-slate-600 hover:text-ink-900"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="rounded-2xl bg-white ring-1 ring-red-200 text-red-600 p-5 mb-6">{error}</p>}
        {loading && !data && <p className="text-slate-500 py-20 text-center">Loading traffic…</p>}

        {data && (
          <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <Tile label="Page views" value={fmt(data.totals.pageviews)}>
                <Change now={data.totals.pageviews} before={data.previous.pageviews} period={period} />
              </Tile>
              <Tile label="Visitors" value={fmt(data.totals.visitors)}>
                <Change now={data.totals.visitors} before={data.previous.visitors} period={period} />
              </Tile>
              <Tile label="Visits" value={fmt(data.totals.sessions)}>
                <Change now={data.totals.sessions} before={data.previous.sessions} period={period} />
              </Tile>
              <Tile label="Pages per visit" value={String(data.totals.pages_per_session)}>
                <p className="text-xs text-slate-500 mt-2">{data.previous.pages_per_session} in the {period}</p>
              </Tile>
              <Tile label="On the site now" value={fmt(data.totals.live_visitors)}>
                <p className="text-xs text-slate-500 mt-2 inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" aria-hidden /> Live · last 5 minutes
                </p>
              </Tile>
            </div>

            <section className="rounded-2xl bg-white ring-1 ring-mist-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h2 className="font-bold text-ink-900">{hourly ? "Today by hour" : "Daily trend"}</h2>
                <div className="flex gap-4 text-sm text-slate-600">
                  {SERIES.map((s) => (
                    <span key={s.key} className="inline-flex items-center gap-2">
                      <span className="w-3 h-[3px] rounded-full" style={{ background: s.color }} aria-hidden />
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <TrendChart data={data.series} hourly={hourly} />
              </div>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-brand-600 font-semibold">Show as table</summary>
                <table className="w-full mt-3 text-left">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-slate-500">
                      <th className="py-2">{hourly ? "Hour" : "Day"}</th>
                      <th className="py-2 text-right">Page views</th>
                      <th className="py-2 text-right">Visitors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.series].reverse().map((d) => (
                      <tr key={d.label} className="border-t border-mist-100">
                        <td className="py-1.5 text-slate-700">{formatLabel(d.label, hourly)}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(d.pageviews)}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(d.visitors)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </section>

            <div className="grid md:grid-cols-2 gap-6">
              <BarList title="Top pages" unit="page views" rows={data.top_pages.map((p) => ({ name: p.path, value: p.pageviews }))} />
              <BarList title="Where visitors come from" unit="visitors" rows={data.referrers.map((r) => ({ name: r.source, value: r.visitors }))} />
              <BarList
                title="Campaigns (UTM links)"
                unit="visitors"
                rows={data.campaigns.map((c) => ({ name: c.campaign ? `${c.source} · ${c.campaign}` : c.source, value: c.visitors }))}
              />
              <BarList
                title="Devices"
                unit="visitors"
                rows={data.devices.map((d) => ({ name: d.device.charAt(0).toUpperCase() + d.device.slice(1), value: d.visitors }))}
              />
            </div>

            <section>
              <h2 className="font-bold text-ink-900 mb-3">Leads in this period</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Tile label="Scoping calls booked" value={fmt(data.leads.scoping_calls)} />
                <Tile label="BuildFlex applications" value={fmt(data.leads.buildflex_applications)} />
                <Tile label="Contact messages" value={fmt(data.leads.contact_messages)} />
                <Tile label="Voucher claims" value={fmt(data.leads.voucher_claims)} />
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
};

export default TrafficPage;
