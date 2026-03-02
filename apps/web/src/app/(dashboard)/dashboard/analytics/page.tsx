"use client";

import { useEffect, useState } from "react";
import { Eye, MousePointerClick, TrendingUp, XCircle } from "lucide-react";

/* ─── Types ─────────────────────────────────────────────── */
type Range = "7d" | "30d" | "90d";

interface PopupStat {
  id: string;
  name: string;
  type: string;
  views: number;
  conversions: number;
  dismissals: number;
}

interface AnalyticsData {
  totalViews: number;
  totalConversions: number;
  avgConversionRate: number;
  totalDismissals: number;
  popups: PopupStat[];
}

/* ─── Mock data ─────────────────────────────────────────── */
const MOCK: Record<Range, AnalyticsData> = {
  "7d": {
    totalViews: 2_840,
    totalConversions: 198,
    avgConversionRate: 6.97,
    totalDismissals: 742,
    popups: [
      { id: "1", name: "Exit Intent — Homepage", type: "modal", views: 1200, conversions: 102, dismissals: 330 },
      { id: "2", name: "Scroll 50% — Blog", type: "banner", views: 840, conversions: 62, dismissals: 280 },
      { id: "3", name: "Welcome Discount", type: "slide-in", views: 800, conversions: 34, dismissals: 132 },
    ],
  },
  "30d": {
    totalViews: 12_430,
    totalConversions: 842,
    avgConversionRate: 6.77,
    totalDismissals: 3_200,
    popups: [
      { id: "1", name: "Exit Intent — Homepage", type: "modal", views: 5100, conversions: 440, dismissals: 1400 },
      { id: "2", name: "Scroll 50% — Blog", type: "banner", views: 4200, conversions: 271, dismissals: 1200 },
      { id: "3", name: "Welcome Discount", type: "slide-in", views: 3130, conversions: 131, dismissals: 600 },
    ],
  },
  "90d": {
    totalViews: 38_900,
    totalConversions: 2_610,
    avgConversionRate: 6.71,
    totalDismissals: 9_800,
    popups: [
      { id: "1", name: "Exit Intent — Homepage", type: "modal", views: 16000, conversions: 1390, dismissals: 4200 },
      { id: "2", name: "Scroll 50% — Blog", type: "banner", views: 12800, conversions: 792, dismissals: 3600 },
      { id: "3", name: "Welcome Discount", type: "slide-in", views: 10100, conversions: 428, dismissals: 2000 },
    ],
  },
};

/* ─── Stat card ─────────────────────────────────────────── */
function StatCard({
  icon: Icon,
  label,
  value,
  iconClass,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  iconClass: string;
}) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-5">
      <div className={`inline-flex p-2 rounded-lg mb-3 ${iconClass}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-white/40 mt-1">{label}</p>
    </div>
  );
}

/* ─── Sparkline (CSS bars) ──────────────────────────────── */
function Sparkline({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  const segments = 8;
  return (
    <div className="flex items-end gap-0.5 h-6">
      {Array.from({ length: segments }).map((_, i) => {
        const segPct = ((i + 1) / segments) * 100;
        const filled = segPct <= pct;
        return (
          <div
            key={i}
            style={{ height: `${20 + (i / segments) * 80}%` }}
            className={`w-1.5 rounded-sm transition-all ${filled ? "bg-[#7c3aed]" : "bg-white/10"}`}
          />
        );
      })}
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?range=${range}`)
      .then((r) => r.json())
      .then((d: AnalyticsData & { error?: string }) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch(() => setData(MOCK[range]))
      .finally(() => setLoading(false));
  }, [range]);

  const maxViews = data ? Math.max(...data.popups.map((p) => p.views), 1) : 1;

  return (
    <div className="p-6 lg:p-8 text-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">Analytics</h1>
          <p className="text-sm text-white/40 mt-1">Track performance across all popups</p>
        </div>

        {/* Date range picker */}
        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
          {(["7d", "30d", "90d"] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                range === r ? "bg-[#7c3aed] text-white" : "text-white/40 hover:text-white"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            icon={Eye}
            label="Total Views"
            value={data.totalViews.toLocaleString()}
            iconClass="bg-blue-500/15 text-blue-400"
          />
          <StatCard
            icon={MousePointerClick}
            label="Total Conversions"
            value={data.totalConversions.toLocaleString()}
            iconClass="bg-emerald-500/15 text-emerald-400"
          />
          <StatCard
            icon={TrendingUp}
            label="Avg Conv. Rate"
            value={`${data.avgConversionRate.toFixed(2)}%`}
            iconClass="bg-[#7c3aed]/20 text-[#a78bfa]"
          />
          <StatCard
            icon={XCircle}
            label="Total Dismissals"
            value={data.totalDismissals.toLocaleString()}
            iconClass="bg-rose-500/15 text-rose-400"
          />
        </div>
      ) : null}

      {/* Bar chart — top popups */}
      {data && data.popups.length > 0 && (
        <div className="rounded-xl bg-white/5 border border-white/10 p-5 mb-6">
          <h2 className="text-sm font-semibold text-white mb-4">Top Popups by Views</h2>
          <div className="space-y-3">
            {[...data.popups]
              .sort((a, b) => b.views - a.views)
              .map((p) => {
                const pct = maxViews > 0 ? (p.views / maxViews) * 100 : 0;
                return (
                  <div key={p.id}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-white/70 truncate max-w-[200px]">{p.name}</span>
                      <span className="text-xs font-semibold text-white ml-2">{p.views.toLocaleString()}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#7c3aed] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Per-popup table */}
      {data && (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/3">
                {["Name", "Type", "Views", "Converts", "Dismissals", "Rate", ""].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-white/40 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.popups.map((p, i) => {
                const rate = p.views > 0 ? ((p.conversions / p.views) * 100).toFixed(1) : "0.0";
                return (
                  <tr
                    key={p.id}
                    className={`border-b border-white/5 hover:bg-white/3 transition-colors ${
                      i === data.popups.length - 1 ? "border-b-0" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5 font-medium text-white max-w-[200px] truncate">{p.name}</td>
                    <td className="px-4 py-3.5 text-white/40 capitalize text-xs">{p.type}</td>
                    <td className="px-4 py-3.5 text-white/70">{p.views.toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-emerald-400">{p.conversions.toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-rose-400">{p.dismissals.toLocaleString()}</td>
                    <td className="px-4 py-3.5">
                      <span className={`font-semibold ${parseFloat(rate) >= 5 ? "text-emerald-400" : "text-white/60"}`}>
                        {rate}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Sparkline value={p.views} max={maxViews} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
