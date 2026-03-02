"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Edit2, Layers } from "lucide-react";

interface Popup {
  id: string;
  name: string;
  type: "banner" | "modal" | "slide-in" | "fullscreen";
  status: "draft" | "active" | "archived";
  createdAt: string;
}

const STATUS_COLORS: Record<Popup["status"], string> = {
  active: "bg-emerald-500/15 text-emerald-400",
  draft: "bg-yellow-500/15 text-yellow-400",
  archived: "bg-white/10 text-white/30",
};

const MOCK_POPUPS: Popup[] = [
  { id: "demo-1", name: "Exit Intent — Homepage", type: "modal", status: "active", createdAt: new Date().toISOString() },
  { id: "demo-2", name: "Scroll 50% — Blog", type: "banner", status: "draft", createdAt: new Date().toISOString() },
  { id: "demo-3", name: "Welcome Discount", type: "slide-in", status: "active", createdAt: new Date().toISOString() },
];

export default function PopupsPage() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/popups")
      .then((r) => r.json())
      .then((data: { popups?: Popup[] }) => {
        setPopups(data.popups ?? MOCK_POPUPS);
      })
      .catch(() => setPopups(MOCK_POPUPS))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 lg:p-8 text-white">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">Popups</h1>
          <p className="text-sm text-white/40 mt-1">Manage your popup campaigns</p>
        </div>
        <Link
          href="/dashboard/popups/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Popup
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : popups.length === 0 ? (
        <div className="text-center py-20">
          <Layers className="w-12 h-12 text-white/10 mx-auto mb-4" />
          <p className="text-white/40 text-sm">No popups yet.</p>
          <Link
            href="/dashboard/popups/new"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create your first popup
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/3">
                <th className="text-left px-4 py-3 text-xs font-medium text-white/40 uppercase tracking-wide">Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-white/40 uppercase tracking-wide">Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-white/40 uppercase tracking-wide">Status</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-white/40 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {popups.map((popup, i) => (
                <tr key={popup.id} className={`border-b border-white/5 hover:bg-white/3 transition-colors ${i === popups.length - 1 ? "border-b-0" : ""}`}>
                  <td className="px-4 py-3.5 font-medium text-white">{popup.name}</td>
                  <td className="px-4 py-3.5 text-white/50 capitalize">{popup.type}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[popup.status]}`}>
                      {popup.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/dashboard/popups/${popup.id}/variants`}
                        className="px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white/80 hover:bg-white/10 transition-colors"
                      >
                        Variants
                      </Link>
                      <Link
                        href={`/dashboard/popups/${popup.id}/edit`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <Edit2 className="w-3 h-3" />
                        Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
