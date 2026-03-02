/**
 * PopupKit Widget
 * Behavioral popup overlays — exit intent, scroll, time on page.
 * <script src="cdn.threestack.io/popupkit/widget.min.js" data-key="pk_live_xxx"></script>
 *
 * Design goals:
 * - < 4KB gzipped, zero dependencies
 * - Works on any site (vanilla JS, React, Vue, etc.)
 * - Cookie-based session & dedup
 * - Graceful degradation if API is unreachable
 */

// ─── Types ───────────────────────────────────────────────────────────────────

interface PopupContent {
  title?: string;
  body?: string;
  ctaText?: string;
  ctaUrl?: string;
  imageUrl?: string;
  backgroundColor?: string;
  textColor?: string;
}

interface Variant {
  id: string;
  name: string;
  contentJson: PopupContent;
  trafficWeight: number;
}

interface TriggerRule {
  id: string;
  type: "exit_intent" | "scroll_pct" | "time_on_page" | "element_click" | "page_url";
  configJson: Record<string, unknown>;
}

interface DisplayRule {
  maxShowsPerSession: number;
  maxShowsTotal: number;
  deviceType: "all" | "desktop" | "mobile";
  urlPattern: string | null;
}

interface Popup {
  id: string;
  name: string;
  type: "banner" | "modal" | "slide-in" | "fullscreen";
  variants: Variant[];
  triggerRules: TriggerRule[];
  displayRule: DisplayRule | null;
}

interface WidgetConfig {
  popups: Popup[];
  apiBase: string;
}

// ─── Utils ───────────────────────────────────────────────────────────────────

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitize CSS color values to prevent CSS injection.
 * Allows hex colors, rgb/rgba, hsl/hsla, and CSS named colors only.
 * Rejects attempts to inject arbitrary CSS via backgroundColor/textColor.
 */
function sanitizeCssColor(value: string): string {
  const v = value.trim();
  // Allow: #rgb #rrggbb #rgba #rrggbbaa
  if (/^#[0-9a-fA-F]{3,8}$/.test(v)) return v;
  // Allow: rgb(...) rgba(...) hsl(...) hsla(...)
  if (/^(rgb|rgba|hsl|hsla)\([^)]{0,60}\)$/.test(v)) return v;
  // Allow: CSS named colors (letters only, max 30 chars)
  if (/^[a-zA-Z]{1,30}$/.test(v)) return v;
  // Anything else is potentially injected CSS — fall back to safe default
  return "inherit";
}

function sanitizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "#";
    }
    return parsed.href;
  } catch {
    return "#";
  }
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]!) : null;
}

function setCookie(name: string, value: string, days = 30): void {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getOrCreateSessionId(): string {
  const key = "pk_session";
  let session = getCookie(key);
  if (!session) {
    session =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2);
    setCookie(key, session, 1); // 1 day session
  }
  return session;
}

function getShowCount(popupId: string): { session: number; total: number } {
  const session = parseInt(getCookie(`pk_s_${popupId}`) ?? "0", 10);
  const total = parseInt(
    localStorage.getItem(`pk_t_${popupId}`) ?? "0",
    10
  );
  return { session, total };
}

function incrementShowCount(popupId: string): void {
  const { session, total } = getShowCount(popupId);
  setCookie(`pk_s_${popupId}`, String(session + 1), 1);
  localStorage.setItem(`pk_t_${popupId}`, String(total + 1));
}

function selectVariant(variants: Variant[]): Variant | null {
  if (!variants.length) return null;

  // Get or assign variant for this session
  const [first] = variants;
  if (!first) return null;
  if (variants.length === 1) return first;

  const cookieKey = `pk_v_${first.id.slice(0, 8)}`;
  const existing = getCookie(cookieKey);
  if (existing) {
    return variants.find((v) => v.id === existing) ?? first;
  }

  // Weighted random selection
  const total = variants.reduce((sum, v) => sum + v.trafficWeight, 0);
  let rand = Math.random() * total;
  for (const variant of variants) {
    rand -= variant.trafficWeight;
    if (rand <= 0) {
      setCookie(cookieKey, variant.id, 30);
      return variant;
    }
  }
  setCookie(cookieKey, first.id, 30);
  return first;
}

function matchesUrlPattern(pattern: string | null): boolean {
  if (!pattern) return true;
  const url = window.location.href;
  try {
    return new RegExp(pattern).test(url);
  } catch {
    return url.includes(pattern);
  }
}

function getDeviceType(): "desktop" | "mobile" {
  return window.innerWidth < 768 ? "mobile" : "desktop";
}

// ─── Event Tracking ──────────────────────────────────────────────────────────

let lastEventTime: Record<string, number> = {};

async function trackEvent(
  apiBase: string,
  popupId: string,
  variantId: string | null,
  type: "view" | "convert" | "dismiss"
): Promise<void> {
  const dedupeKey = `${popupId}:${type}`;
  const now = Date.now();

  if (lastEventTime[dedupeKey] && now - lastEventTime[dedupeKey]! < 60_000) {
    return; // dedup: 60s window
  }
  lastEventTime[dedupeKey] = now;

  try {
    await fetch(`${apiBase}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        popupId,
        variantId,
        type,
        sessionId: getOrCreateSessionId(),
        url: window.location.href,
      }),
      keepalive: true,
    });
  } catch {
    // Graceful degradation — never crash the host site
  }
}

// ─── DOM Injection ───────────────────────────────────────────────────────────

function renderPopup(
  popup: Popup,
  variant: Variant,
  apiBase: string
): void {
  const content = variant.contentJson;
  // Validate IDs are UUIDs before using in DOM to prevent injection via
  // a compromised/spoofed API response embedding arbitrary strings.
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const popupId = UUID_RE.test(popup.id) ? popup.id : "";
  const variantId = UUID_RE.test(variant.id) ? variant.id : "";
  if (!popupId) return; // refuse to render with invalid ID
  const containerId = `pk-popup-${popupId}`;

  // Prevent duplicate rendering
  if (document.getElementById(containerId)) return;

  const bg = content.backgroundColor
    ? sanitizeCssColor(content.backgroundColor)
    : "#ffffff";
  const fg = content.textColor ? sanitizeCssColor(content.textColor) : "#111827";
  const title = content.title ? escapeHtml(content.title) : "";
  const body = content.body ? escapeHtml(content.body) : "";
  const ctaText = content.ctaText ? escapeHtml(content.ctaText) : "Learn More";
  const ctaUrl = content.ctaUrl ? sanitizeUrl(content.ctaUrl) : "#";

  const overlayStyle =
    popup.type === "modal" || popup.type === "fullscreen"
      ? `position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:999998;display:flex;align-items:center;justify-content:center;`
      : ``;

  const containerStyle: Record<string, string> = {
    banner: `position:fixed;top:0;left:0;right:0;z-index:999999;background:${bg};color:${fg};padding:12px 20px;display:flex;align-items:center;justify-content:center;gap:16px;box-shadow:0 2px 8px rgba(0,0,0,0.15);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;`,
    modal: `background:${bg};color:${fg};border-radius:16px;padding:32px;max-width:480px;width:90%;position:relative;box-shadow:0 20px 60px rgba(0,0,0,0.3);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;`,
    "slide-in": `position:fixed;bottom:24px;right:24px;z-index:999999;background:${bg};color:${fg};border-radius:12px;padding:24px;max-width:360px;box-shadow:0 8px 32px rgba(0,0,0,0.2);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;`,
    fullscreen: `background:${bg};color:${fg};padding:48px;max-width:600px;width:90%;text-align:center;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,0.3);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;`,
  };

  const wrapper = document.createElement("div");
  wrapper.id = containerId;

  if (popup.type === "modal" || popup.type === "fullscreen") {
    wrapper.setAttribute("style", overlayStyle);
    wrapper.setAttribute("role", "dialog");
    wrapper.setAttribute("aria-modal", "true");
    wrapper.setAttribute("aria-label", title || "Popup");
  }

  const inner = document.createElement("div");
  inner.setAttribute("style", containerStyle[popup.type] ?? containerStyle["modal"]!);

  inner.innerHTML = `
    ${title ? `<h2 style="margin:0 0 8px;font-size:1.25rem;font-weight:700;">${title}</h2>` : ""}
    ${body ? `<p style="margin:0 0 16px;font-size:0.95rem;opacity:0.85;">${body}</p>` : ""}
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
      ${
        content.ctaUrl
          ? `<a href="${ctaUrl}" style="display:inline-block;background:#f97316;color:#fff;padding:8px 20px;border-radius:8px;text-decoration:none;font-weight:600;font-size:0.9rem;" onclick="document.getElementById('${containerId}')?.remove();">${ctaText}</a>`
          : ""
      }
      <button onclick="document.getElementById('${containerId}')?.remove();" style="background:none;border:none;cursor:pointer;font-size:0.85rem;opacity:0.6;padding:4px 8px;color:inherit;">Dismiss</button>
    </div>
  `;

  // Close button for modal/fullscreen
  if (popup.type === "modal" || popup.type === "fullscreen") {
    const closeBtn = document.createElement("button");
    closeBtn.setAttribute(
      "style",
      "position:absolute;top:12px;right:12px;background:none;border:none;cursor:pointer;font-size:1.25rem;opacity:0.5;color:inherit;"
    );
    closeBtn.innerHTML = "×";
    closeBtn.setAttribute("aria-label", "Close popup");
    closeBtn.onclick = () => {
      wrapper.remove();
      void trackEvent(apiBase, popupId, variantId, "dismiss");
    };
    inner.appendChild(closeBtn);
  }

  wrapper.appendChild(inner);
  document.body.appendChild(wrapper);

  // Track view event
  void trackEvent(apiBase, popupId, variantId, "view");
  incrementShowCount(popupId);

  // Track conversion on CTA click
  inner.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      void trackEvent(apiBase, popupId, variantId, "convert");
    });
  });

  // Close overlay on backdrop click
  if (popup.type === "modal" || popup.type === "fullscreen") {
    wrapper.addEventListener("click", (e) => {
      if (e.target === wrapper) {
        wrapper.remove();
        void trackEvent(apiBase, popupId, variantId, "dismiss");
      }
    });
  }
}

// ─── Display Logic ───────────────────────────────────────────────────────────

function canShowPopup(popup: Popup): boolean {
  const rule = popup.displayRule;
  if (!rule) return true;

  // Device targeting
  const device = getDeviceType();
  if (rule.deviceType !== "all" && rule.deviceType !== device) return false;

  // URL pattern
  if (!matchesUrlPattern(rule.urlPattern)) return false;

  // Frequency caps
  const { session, total } = getShowCount(popup.id);
  if (session >= rule.maxShowsPerSession) return false;
  if (total >= rule.maxShowsTotal) return false;

  return true;
}

function triggerPopup(popup: Popup, config: WidgetConfig): void {
  if (!canShowPopup(popup)) return;

  const variant = selectVariant(popup.variants);
  if (!variant) return;

  renderPopup(popup, variant, config.apiBase);
}

function installTriggers(popup: Popup, config: WidgetConfig): void {
  for (const trigger of popup.triggerRules) {
    switch (trigger.type) {
      case "exit_intent": {
        let fired = false;
        document.addEventListener(
          "mouseleave",
          (e) => {
            if (fired || e.clientY > 0) return;
            fired = true;
            triggerPopup(popup, config);
          },
          { passive: true }
        );
        break;
      }

      case "scroll_pct": {
        const pct = (trigger.configJson["pct"] as number | undefined) ?? 50;
        let fired = false;
        window.addEventListener(
          "scroll",
          () => {
            if (fired) return;
            const scrolled =
              window.scrollY /
              (document.documentElement.scrollHeight - window.innerHeight);
            if (scrolled * 100 >= pct) {
              fired = true;
              triggerPopup(popup, config);
            }
          },
          { passive: true }
        );
        break;
      }

      case "time_on_page": {
        const seconds =
          (trigger.configJson["seconds"] as number | undefined) ?? 30;
        setTimeout(() => triggerPopup(popup, config), seconds * 1000);
        break;
      }

      case "element_click": {
        const selector =
          (trigger.configJson["selector"] as string | undefined) ?? "";
        if (!selector) break;
        document.querySelectorAll(selector).forEach((el) => {
          el.addEventListener("click", () => triggerPopup(popup, config), {
            once: true,
          });
        });
        break;
      }

      case "page_url": {
        const pattern =
          (trigger.configJson["pattern"] as string | undefined) ?? "";
        if (matchesUrlPattern(pattern)) {
          triggerPopup(popup, config);
        }
        break;
      }
    }
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────

async function init(): Promise<void> {
  const script = document.currentScript as HTMLScriptElement | null;
  const apiKey = script?.getAttribute("data-key") ?? "";

  if (!apiKey.startsWith("pk_live_")) {
    console.warn("[PopupKit] Invalid or missing data-key attribute");
    return;
  }

  // Infer API base from script src or fallback
  const src = script?.src ?? "";
  const apiBase = src.includes("cdn.threestack.io")
    ? "https://popupkit.threestack.io"
    : src.replace(/\/widget\.min\.js.*$/, "").replace("/cdn", "") ||
      "https://popupkit.threestack.io";

  let config: WidgetConfig;
  try {
    const res = await fetch(
      `${apiBase}/api/widget/config?key=${encodeURIComponent(apiKey)}`,
      {
        headers: { Accept: "application/json" },
      }
    );
    if (!res.ok) throw new Error(`Config fetch failed: ${res.status}`);
    const data = (await res.json()) as { popups: Popup[] };
    config = { popups: data.popups, apiBase };
  } catch {
    // Graceful degradation
    return;
  }

  // Install triggers for all active popups
  for (const popup of config.popups) {
    if (popup.triggerRules.length === 0) {
      // No triggers = show immediately (with display rules check)
      setTimeout(() => triggerPopup(popup, config), 500);
    } else {
      installTriggers(popup, config);
    }
  }
}

// Auto-init when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => void init());
} else {
  void init();
}
