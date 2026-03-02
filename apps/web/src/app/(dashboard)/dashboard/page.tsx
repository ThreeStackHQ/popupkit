import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Link from "next/link";

export const metadata = { title: "Dashboard" };

async function getDashboardStats() {
  // Mock data — replace with real API call when /api/analytics is ready
  return {
    totalViews: 12_430,
    conversions: 842,
    avgRate: 6.78,
  };
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const stats = await getDashboardStats();

  const cards = [
    {
      label: "Total Views",
      value: stats.totalViews.toLocaleString(),
      change: "+18%",
      positive: true,
    },
    {
      label: "Conversions",
      value: stats.conversions.toLocaleString(),
      change: "+12%",
      positive: true,
    },
    {
      label: "Avg Conv. Rate",
      value: `${stats.avgRate.toFixed(2)}%`,
      change: "+0.4pp",
      positive: true,
    },
  ];

  return (
    <div className="p-6 lg:p-8 text-white">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">
          Welcome back{session.user.email ? `, ${session.user.email.split("@")[0]}` : ""}
        </h1>
        <p className="mt-1 text-sm text-white/40">
          Here&apos;s what&apos;s happening with your popups today.
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl bg-white/5 border border-white/10 p-5"
          >
            <p className="text-xs font-medium text-white/40 uppercase tracking-wide mb-2">
              {card.label}
            </p>
            <p className="text-3xl font-bold text-white">{card.value}</p>
            <p
              className={`mt-1 text-xs font-medium ${card.positive ? "text-emerald-400" : "text-rose-400"}`}
            >
              {card.change} vs last period
            </p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="rounded-xl bg-white/5 border border-white/10 p-6">
        <h2 className="text-base font-semibold text-white mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/popups/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] transition-colors"
          >
            + New Popup
          </Link>
          <Link
            href="/dashboard/popups"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 text-white/70 text-sm font-medium hover:bg-white/15 transition-colors"
          >
            View All Popups
          </Link>
          <Link
            href="/dashboard/analytics"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 text-white/70 text-sm font-medium hover:bg-white/15 transition-colors"
          >
            Analytics
          </Link>
        </div>
      </div>
    </div>
  );
}
