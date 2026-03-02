"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Save, Maximize2, Minus, Layers, Square, X } from "lucide-react";

/* ─── Types ─────────────────────────────────────────────── */
type PopupType = "modal" | "banner" | "slide-in" | "fullscreen";
type PopupStatus = "draft" | "active" | "archived";
type TriggerType = "exit_intent" | "scroll_pct" | "time_on_page" | "element_click" | "page_url";
type Device = "all" | "desktop" | "mobile";

interface ContentJson {
  headline: string;
  body: string;
  buttonText: string;
  buttonUrl: string;
}

interface TriggerConfig {
  type: TriggerType;
  scrollPct?: number;
  seconds?: number;
  selector?: string;
  url?: string;
}

interface DisplayRules {
  maxShowsPerSession: number;
  maxShowsTotal: number;
  device: Device;
  urlPattern: string;
}

interface PopupState {
  name: string;
  type: PopupType;
  status: PopupStatus;
  trigger: TriggerConfig;
  displayRules: DisplayRules;
  content: ContentJson;
}

/* ─── Constants ─────────────────────────────────────────── */
const TYPE_OPTS: { value: PopupType; label: string; icon: React.ReactNode }[] = [
  { value: "modal", label: "Modal", icon: <Square className="w-3.5 h-3.5" /> },
  { value: "banner", label: "Banner", icon: <Minus className="w-3.5 h-3.5" /> },
  { value: "slide-in", label: "Slide-in", icon: <Layers className="w-3.5 h-3.5" /> },
  { value: "fullscreen", label: "Fullscreen", icon: <Maximize2 className="w-3.5 h-3.5" /> },
];

const TRIGGER_OPTS: { value: TriggerType; label: string }[] = [
  { value: "exit_intent", label: "Exit Intent" },
  { value: "scroll_pct", label: "Scroll %" },
  { value: "time_on_page", label: "Time on Page" },
  { value: "element_click", label: "Element Click" },
  { value: "page_url", label: "Page URL" },
];

const DEVICE_OPTS: { value: Device; label: string }[] = [
  { value: "all", label: "All Devices" },
  { value: "desktop", label: "Desktop" },
  { value: "mobile", label: "Mobile" },
];

const DEFAULTS: PopupState = {
  name: "Untitled Popup",
  type: "modal",
  status: "draft",
  trigger: { type: "exit_intent" },
  displayRules: { maxShowsPerSession: 1, maxShowsTotal: 5, device: "all", urlPattern: "" },
  content: { headline: "Don't Miss Out!", body: "Sign up today and get 20% off your first purchase.", buttonText: "Get the Deal", buttonUrl: "" },
};

/* ─── Helpers ───────────────────────────────────────────── */
function labelClass(extra = "") {
  return `block text-xs font-medium text-white/50 mb-1 ${extra}`;
}
function inputClass(extra = "") {
  return `w-full px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs placeholder-white/20 focus:outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed] ${extra}`;
}

/* ─── Preview component ──────────────────────────────────── */
function PopupPreview({ popup }: { popup: PopupState }) {
  const { type, content } = popup;

  const card = (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden max-w-sm w-full">
      <div className="bg-[#7c3aed] px-6 py-4">
        <p className="text-white font-semibold text-sm">{content.headline || "Headline"}</p>
      </div>
      <div className="px-6 py-4">
        <p className="text-gray-600 text-xs mb-4">{content.body || "Body text here..."}</p>
        {content.buttonText && (
          <a
            href={content.buttonUrl || "#"}
            className="inline-block px-4 py-2 bg-[#7c3aed] text-white text-xs rounded-lg font-medium"
          >
            {content.buttonText}
          </a>
        )}
      </div>
    </div>
  );

  if (type === "modal") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
        {card}
      </div>
    );
  }
  if (type === "fullscreen") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#7c3aed]/90">
        <div className="bg-white rounded-2xl max-w-sm w-full p-8 text-center">
          <p className="font-semibold text-gray-900 mb-2">{content.headline || "Headline"}</p>
          <p className="text-gray-500 text-xs mb-4">{content.body}</p>
          {content.buttonText && (
            <button className="px-6 py-2.5 bg-[#7c3aed] text-white text-xs rounded-lg font-medium">
              {content.buttonText}
            </button>
          )}
        </div>
      </div>
    );
  }
  if (type === "banner") {
    return (
      <div className="absolute top-0 inset-x-0 bg-[#7c3aed] flex items-center justify-between px-6 py-3">
        <div>
          <span className="text-white text-xs font-semibold">{content.headline} </span>
          <span className="text-white/80 text-xs">{content.body}</span>
        </div>
        {content.buttonText && (
          <button className="ml-4 px-3 py-1 bg-white text-[#7c3aed] text-xs rounded-lg font-medium flex-shrink-0">
            {content.buttonText}
          </button>
        )}
      </div>
    );
  }
  // slide-in
  return (
    <div className="absolute bottom-6 right-6">
      <div className="bg-white rounded-xl shadow-xl p-4 max-w-[220px]">
        <p className="text-gray-900 font-semibold text-xs mb-1">{content.headline}</p>
        <p className="text-gray-500 text-xs mb-3">{content.body}</p>
        {content.buttonText && (
          <button className="px-3 py-1.5 bg-[#7c3aed] text-white text-xs rounded-lg font-medium w-full">
            {content.buttonText}
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Panel section wrapper ──────────────────────────────── */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/5 px-4 py-4">
      <p className="text-xs font-semibold text-white/30 uppercase tracking-widest mb-3">{title}</p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────── */
export default function PopupEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [popup, setPopup] = useState<PopupState>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Fetch popup */
  useEffect(() => {
    fetch(`/api/popups/${id}`)
      .then((r) => r.json())
      .then((data: { popup?: { name?: string; type?: string; status?: string; contentJson?: Partial<ContentJson> } }) => {
        if (data.popup) {
          const p = data.popup;
          setPopup((prev) => ({
            ...prev,
            name: p.name ?? prev.name,
            type: (p.type as PopupType) ?? prev.type,
            status: (p.status as PopupStatus) ?? prev.status,
            content: { ...prev.content, ...(p.contentJson as Partial<ContentJson> ?? {}) },
          }));
        }
      })
      .catch(() => {}) // use defaults on error
      .finally(() => setLoading(false));
  }, [id]);

  /* Merge helper */
  const update = useCallback((patch: Partial<PopupState>) => {
    setPopup((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  }, []);

  /* Save */
  async function handleSave() {
    setSaving(true);
    try {
      await fetch(`/api/popups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: popup.name,
          type: popup.type,
          status: popup.status,
          contentJson: popup.content,
        }),
      });
      setSaved(true);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-white/30 text-sm">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full text-white">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3 px-4 h-12 border-b border-white/10 bg-[#0f0f0f] flex-shrink-0">
        <Link
          href="/dashboard/popups"
          className="p-1 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <input
          type="text"
          value={popup.name}
          onChange={(e) => update({ name: e.target.value })}
          className="flex-1 bg-transparent text-sm font-medium text-white placeholder-white/20 focus:outline-none"
        />

        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => setPreview((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            {preview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {preview ? "Hide" : "Preview"}
          </button>

          <button
            onClick={() => void handleSave()}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7c3aed] text-white text-xs font-medium hover:bg-[#6d28d9] disabled:opacity-60 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving…" : saved ? "Saved ✓" : "Save"}
          </button>
        </div>
      </div>

      {/* ── Body (3 panels) ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left panel ── */}
        <div className="w-[280px] flex-shrink-0 border-r border-white/5 overflow-y-auto bg-[#0f0f0f]">
          {/* Basic */}
          <Section title="Basic">
            <div>
              <label className={labelClass()}>Name</label>
              <input
                type="text"
                value={popup.name}
                onChange={(e) => update({ name: e.target.value })}
                className={inputClass()}
              />
            </div>

            <div>
              <label className={labelClass()}>Type</label>
              <div className="grid grid-cols-2 gap-1.5">
                {TYPE_OPTS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => update({ type: o.value })}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      popup.type === o.value
                        ? "border-[#7c3aed] bg-[#7c3aed]/10 text-[#a78bfa]"
                        : "border-white/10 text-white/50 hover:border-white/20"
                    }`}
                  >
                    {o.icon}{o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass()}>Status</label>
              <select
                value={popup.status}
                onChange={(e) => update({ status: e.target.value as PopupStatus })}
                className={inputClass()}
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </Section>

          {/* Trigger */}
          <Section title="Trigger">
            <div>
              <label className={labelClass()}>Trigger Type</label>
              <select
                value={popup.trigger.type}
                onChange={(e) => update({ trigger: { type: e.target.value as TriggerType } })}
                className={inputClass()}
              >
                {TRIGGER_OPTS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {popup.trigger.type === "scroll_pct" && (
              <div>
                <label className={labelClass()}>Scroll % (0–100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={popup.trigger.scrollPct ?? 50}
                  onChange={(e) =>
                    update({ trigger: { ...popup.trigger, scrollPct: Number(e.target.value) } })
                  }
                  className={inputClass()}
                />
              </div>
            )}
            {popup.trigger.type === "time_on_page" && (
              <div>
                <label className={labelClass()}>Seconds on page</label>
                <input
                  type="number"
                  min={1}
                  value={popup.trigger.seconds ?? 10}
                  onChange={(e) =>
                    update({ trigger: { ...popup.trigger, seconds: Number(e.target.value) } })
                  }
                  className={inputClass()}
                />
              </div>
            )}
            {popup.trigger.type === "element_click" && (
              <div>
                <label className={labelClass()}>CSS Selector</label>
                <input
                  type="text"
                  placeholder="#signup-btn"
                  value={popup.trigger.selector ?? ""}
                  onChange={(e) =>
                    update({ trigger: { ...popup.trigger, selector: e.target.value } })
                  }
                  className={inputClass()}
                />
              </div>
            )}
            {popup.trigger.type === "page_url" && (
              <div>
                <label className={labelClass()}>URL (exact or wildcard)</label>
                <input
                  type="text"
                  placeholder="https://example.com/pricing"
                  value={popup.trigger.url ?? ""}
                  onChange={(e) =>
                    update({ trigger: { ...popup.trigger, url: e.target.value } })
                  }
                  className={inputClass()}
                />
              </div>
            )}
          </Section>

          {/* Display Rules */}
          <Section title="Display Rules">
            <div>
              <label className={labelClass()}>Max shows / session</label>
              <input
                type="number"
                min={1}
                value={popup.displayRules.maxShowsPerSession}
                onChange={(e) =>
                  update({ displayRules: { ...popup.displayRules, maxShowsPerSession: Number(e.target.value) } })
                }
                className={inputClass()}
              />
            </div>
            <div>
              <label className={labelClass()}>Max shows total</label>
              <input
                type="number"
                min={1}
                value={popup.displayRules.maxShowsTotal}
                onChange={(e) =>
                  update({ displayRules: { ...popup.displayRules, maxShowsTotal: Number(e.target.value) } })
                }
                className={inputClass()}
              />
            </div>
            <div>
              <label className={labelClass()}>Device</label>
              <div className="flex gap-1">
                {DEVICE_OPTS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() =>
                      update({ displayRules: { ...popup.displayRules, device: o.value } })
                    }
                    className={`flex-1 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      popup.displayRules.device === o.value
                        ? "border-[#7c3aed] bg-[#7c3aed]/10 text-[#a78bfa]"
                        : "border-white/10 text-white/50 hover:border-white/20"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelClass()}>URL Pattern (wildcard)</label>
              <input
                type="text"
                placeholder="https://example.com/*"
                value={popup.displayRules.urlPattern}
                onChange={(e) =>
                  update({ displayRules: { ...popup.displayRules, urlPattern: e.target.value } })
                }
                className={inputClass()}
              />
            </div>
          </Section>
        </div>

        {/* ── Center canvas ── */}
        <div className="flex-1 bg-[#f3f4f6] relative overflow-hidden">
          {preview ? (
            <PopupPreview popup={popup} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-400">
                <Eye className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Preview hidden</p>
              </div>
            </div>
          )}
          <div className="absolute top-3 left-3 text-xs text-gray-400 bg-white/80 px-2 py-1 rounded-full">
            Live Preview
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="w-[280px] flex-shrink-0 border-l border-white/5 overflow-y-auto bg-[#0f0f0f]">
          <Section title="Content">
            <div>
              <label className={labelClass()}>Headline</label>
              <input
                type="text"
                value={popup.content.headline}
                onChange={(e) =>
                  update({ content: { ...popup.content, headline: e.target.value } })
                }
                className={inputClass()}
              />
            </div>
            <div>
              <label className={labelClass()}>Body Text</label>
              <textarea
                rows={3}
                value={popup.content.body}
                onChange={(e) =>
                  update({ content: { ...popup.content, body: e.target.value } })
                }
                className={`${inputClass()} resize-none`}
              />
            </div>
            <div>
              <label className={labelClass()}>Button Text</label>
              <input
                type="text"
                value={popup.content.buttonText}
                onChange={(e) =>
                  update({ content: { ...popup.content, buttonText: e.target.value } })
                }
                className={inputClass()}
              />
            </div>
            <div>
              <label className={labelClass()}>Button URL</label>
              <input
                type="url"
                placeholder="https://example.com"
                value={popup.content.buttonUrl}
                onChange={(e) =>
                  update({ content: { ...popup.content, buttonUrl: e.target.value } })
                }
                className={inputClass()}
              />
            </div>
          </Section>

          <div className="px-4 py-4">
            <Link
              href={`/dashboard/popups/${id}/variants`}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-white/10 text-white/50 text-xs hover:border-[#7c3aed] hover:text-[#a78bfa] transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              Manage A/B Variants
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
