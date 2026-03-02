"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Maximize2, Minus, Layers, Square } from "lucide-react";

type PopupType = "modal" | "banner" | "slide-in" | "fullscreen";

const TYPE_OPTIONS: { value: PopupType; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: "modal", label: "Modal", icon: <Square className="w-4 h-4" />, desc: "Centered overlay" },
  { value: "banner", label: "Banner", icon: <Minus className="w-4 h-4" />, desc: "Top or bottom bar" },
  { value: "slide-in", label: "Slide-in", icon: <Layers className="w-4 h-4" />, desc: "Corner popup" },
  { value: "fullscreen", label: "Fullscreen", icon: <Maximize2 className="w-4 h-4" />, desc: "Full takeover" },
];

export default function NewPopupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<PopupType>("modal");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Name is required"); return; }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/popups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), type }),
      });
      const data = await res.json() as { popup?: { id: string }; error?: string };
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Failed to create");
      if (data.popup?.id) {
        router.push(`/dashboard/popups/${data.popup.id}/edit`);
      } else {
        router.push("/dashboard/popups");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create popup");
      setSaving(false);
    }
  }

  return (
    <div className="p-6 lg:p-8 text-white">
      <div className="flex items-center gap-3 mb-8">
        <Link
          href="/dashboard/popups"
          className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-semibold text-white">Create New Popup</h1>
      </div>

      <form onSubmit={(e) => void handleCreate(e)} className="max-w-lg space-y-6">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-white/70 mb-1.5">
            Popup Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Exit Intent — Homepage"
            className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/20 text-sm focus:outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed]"
          />
        </div>

        {/* Type */}
        <div>
          <label className="block text-sm font-medium text-white/70 mb-3">
            Popup Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            {TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setType(opt.value)}
                className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                  type === opt.value
                    ? "border-[#7c3aed] bg-[#7c3aed]/10"
                    : "border-white/10 bg-white/5 hover:border-white/20"
                }`}
              >
                <span className={type === opt.value ? "text-[#a78bfa]" : "text-white/40"}>
                  {opt.icon}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{opt.label}</p>
                  <p className="text-xs text-white/40 mt-0.5">{opt.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-rose-400">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] disabled:opacity-50 transition-colors"
          >
            {saving ? "Creating..." : "Create Popup"}
          </button>
          <Link
            href="/dashboard/popups"
            className="px-5 py-2 rounded-lg bg-white/10 text-white/70 text-sm font-medium hover:bg-white/15 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
