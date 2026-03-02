"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, AlertTriangle } from "lucide-react";

/* ─── Types ─────────────────────────────────────────────── */
interface Variant {
  id: string;
  name: string;
  trafficWeight: number;
  contentJson: {
    headline?: string;
    body?: string;
    buttonText?: string;
  };
  isControl?: boolean;
}

interface NewVariant {
  name: string;
  weight: number;
}

/* ─── Mock data ─────────────────────────────────────────── */
const MOCK_VARIANTS: Variant[] = [
  { id: "v1", name: "Control", trafficWeight: 60, contentJson: { headline: "Don't Miss Out!", body: "Sign up and get 20% off.", buttonText: "Get the Deal" }, isControl: true },
  { id: "v2", name: "Urgency variant", trafficWeight: 40, contentJson: { headline: "Last Chance!", body: "Only hours left on this offer.", buttonText: "Claim Now" } },
];

/* ─── Helpers ───────────────────────────────────────────── */
function totalWeight(variants: Variant[]) {
  return variants.reduce((s, v) => s + v.trafficWeight, 0);
}

function clampWeight(n: number) {
  return Math.max(0, Math.min(100, n));
}

/* ─── Add Variant Dialog ────────────────────────────────── */
function AddVariantDialog({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (v: NewVariant) => void;
}) {
  const [name, setName] = useState("");
  const [weight, setWeight] = useState(10);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 w-full max-w-sm mx-4">
        <h2 className="text-base font-semibold text-white mb-4">Add Variant</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Variant Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Urgency variant"
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm placeholder-white/20 focus:outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed]"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">
              Traffic Weight: <span className="text-white">{weight}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="w-full accent-[#7c3aed]"
            />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => {
              if (name.trim()) onAdd({ name: name.trim(), weight });
            }}
            disabled={!name.trim()}
            className="flex-1 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] disabled:opacity-50 transition-colors"
          >
            Add Variant
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white/10 text-white/70 text-sm font-medium hover:bg-white/15 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Delete Confirm Dialog ─────────────────────────────── */
function DeleteDialog({
  variantName,
  onClose,
  onConfirm,
}: {
  variantName: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 w-full max-w-sm mx-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-rose-500/15 flex items-center justify-center">
            <Trash2 className="w-4 h-4 text-rose-400" />
          </div>
          <h2 className="text-base font-semibold text-white">Delete Variant</h2>
        </div>
        <p className="text-sm text-white/50 mb-6">
          Are you sure you want to delete &quot;{variantName}&quot;? This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition-colors"
          >
            Delete
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white/10 text-white/70 text-sm font-medium hover:bg-white/15 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function VariantsPage() {
  const { id } = useParams<{ id: string }>();
  const [popupName, setPopupName] = useState("Popup");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Variant | null>(null);
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  /* Fetch */
  useEffect(() => {
    // Fetch popup name
    fetch(`/api/popups/${id}`)
      .then((r) => r.json())
      .then((d: { popup?: { name?: string } }) => {
        if (d.popup?.name) setPopupName(d.popup.name);
      })
      .catch(() => {});

    // Fetch variants
    fetch(`/api/popups/${id}/variants`)
      .then((r) => r.json())
      .then((d: { variants?: Variant[] }) => setVariants(d.variants ?? MOCK_VARIANTS))
      .catch(() => setVariants(MOCK_VARIANTS))
      .finally(() => setLoading(false));
  }, [id]);

  const total = totalWeight(variants);
  const balanced = total === 100;

  /* Patch variant (debounced) */
  const patchVariant = useCallback(
    (variantId: string, patch: Partial<Variant>) => {
      if (saveTimers.current[variantId]) {
        clearTimeout(saveTimers.current[variantId]);
      }
      saveTimers.current[variantId] = setTimeout(() => {
        fetch(`/api/variants/${variantId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }).catch(() => {});
      }, 800);
    },
    []
  );

  function updateVariant(variantId: string, patch: Partial<Variant>) {
    setVariants((prev) =>
      prev.map((v) => (v.id === variantId ? { ...v, ...patch } : v))
    );
    patchVariant(variantId, patch);
  }

  /* Add */
  async function handleAdd({ name, weight }: NewVariant) {
    setShowAdd(false);
    try {
      const res = await fetch(`/api/popups/${id}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, trafficWeight: weight, contentJson: {} }),
      });
      const data = await res.json() as { variant?: Variant };
      if (data.variant) {
        setVariants((prev) => [...prev, data.variant!]);
      } else {
        const mockNew: Variant = {
          id: `local-${Date.now()}`,
          name,
          trafficWeight: weight,
          contentJson: {},
        };
        setVariants((prev) => [...prev, mockNew]);
      }
    } catch {
      const mockNew: Variant = {
        id: `local-${Date.now()}`,
        name,
        trafficWeight: weight,
        contentJson: {},
      };
      setVariants((prev) => [...prev, mockNew]);
    }
  }

  /* Delete */
  async function handleDelete(variant: Variant) {
    setDeleteTarget(null);
    setVariants((prev) => prev.filter((v) => v.id !== variant.id));
    try {
      await fetch(`/api/variants/${variant.id}`, { method: "DELETE" });
    } catch {
      // Optimistic - don't roll back in dev
    }
  }

  return (
    <div className="p-6 lg:p-8 text-white">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          href={`/dashboard/popups/${id}/edit`}
          className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-white">
            {popupName} — Variants
          </h1>
          <p className="text-xs text-white/40 mt-0.5">A/B test different popup versions</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Variant
        </button>
      </div>

      {/* Weight warning */}
      {!loading && !balanced && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-5">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <p className="text-sm text-amber-300">
            Traffic weights total <strong>{total}%</strong> — must equal exactly 100% to go live.
          </p>
        </div>
      )}

      {/* Variants list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : variants.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-white/30 text-sm">No variants yet. Add one to start A/B testing.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {variants.map((variant) => (
            <div
              key={variant.id}
              className="rounded-xl bg-white/5 border border-white/10 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                {/* Left: name + content preview */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      value={variant.name}
                      onChange={(e) => updateVariant(variant.id, { name: e.target.value })}
                      className="bg-transparent text-sm font-medium text-white focus:outline-none border-b border-transparent focus:border-white/20 pb-0.5"
                    />
                    {variant.isControl && (
                      <span className="px-1.5 py-0.5 rounded text-xs bg-[#7c3aed]/20 text-[#a78bfa] font-medium">
                        Control
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-white/30 space-y-0.5">
                    {variant.contentJson.headline && (
                      <p>
                        <span className="text-white/20">Headline: </span>
                        {variant.contentJson.headline}
                      </p>
                    )}
                    {variant.contentJson.body && (
                      <p className="truncate">
                        <span className="text-white/20">Body: </span>
                        {variant.contentJson.body}
                      </p>
                    )}
                    {variant.contentJson.buttonText && (
                      <p>
                        <span className="text-white/20">CTA: </span>
                        {variant.contentJson.buttonText}
                      </p>
                    )}
                    {!variant.contentJson.headline && !variant.contentJson.body && (
                      <p className="italic">No content set</p>
                    )}
                  </div>
                </div>

                {/* Right: weight + actions */}
                <div className="flex flex-col items-end gap-3 flex-shrink-0">
                  <button
                    onClick={() => !variant.isControl && setDeleteTarget(variant)}
                    disabled={variant.isControl}
                    className="p-1 text-white/20 hover:text-rose-400 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                    title="Delete variant"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href={`/dashboard/popups/${id}/edit`}
                    className="text-xs text-[#a78bfa] hover:text-white transition-colors"
                  >
                    Edit content →
                  </Link>
                </div>
              </div>

              {/* Weight slider */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-white/40">Traffic Weight</label>
                  <span className="text-xs font-semibold text-white">{variant.trafficWeight}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={variant.trafficWeight}
                  onChange={(e) =>
                    updateVariant(variant.id, { trafficWeight: clampWeight(Number(e.target.value)) })
                  }
                  className="w-full accent-[#7c3aed]"
                />
                {/* Mini bar */}
                <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#7c3aed] rounded-full transition-all"
                    style={{ width: `${variant.trafficWeight}%` }}
                  />
                </div>
              </div>
            </div>
          ))}

          {/* Total row */}
          <div className={`flex items-center justify-end gap-2 pt-1 text-sm font-medium ${balanced ? "text-emerald-400" : "text-amber-400"}`}>
            Total: {total}%
            {balanced && " ✓"}
          </div>
        </div>
      )}

      {/* Dialogs */}
      {showAdd && (
        <AddVariantDialog onClose={() => setShowAdd(false)} onAdd={(v) => void handleAdd(v)} />
      )}
      {deleteTarget && (
        <DeleteDialog
          variantName={deleteTarget.name}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => void handleDelete(deleteTarget)}
        />
      )}
    </div>
  );
}
