/**
 * CORS helpers for PopupKit API routes.
 *
 * Widget endpoints (e.g. /api/widget/config, /api/events) must allow any
 * origin because the widget runs on arbitrary third-party websites.
 *
 * Admin/dashboard API routes must NOT have a wildcard origin — they should
 * only be callable from the PopupKit dashboard itself.
 *
 * Usage in a Route Handler:
 *
 *   // Widget endpoint (open CORS):
 *   export async function GET(req: Request) {
 *     if (req.method === "OPTIONS") return widgetCorsHeaders();
 *     const res = NextResponse.json(data);
 *     return applyWidgetCors(res);
 *   }
 *
 *   // Admin endpoint (same-origin only):
 *   export async function POST(req: Request) {
 *     // No CORS headers needed; browser SOP + NextAuth session protect this.
 *   }
 */

import { NextResponse } from "next/server";

const WIDGET_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
} as const;

/**
 * Apply wildcard CORS headers to a response for widget-accessible endpoints.
 */
export function applyWidgetCors(res: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(WIDGET_CORS)) {
    res.headers.set(key, value);
  }
  return res;
}

/**
 * Return a 204 preflight response for widget OPTIONS requests.
 */
export function widgetCorsPreflight(): NextResponse {
  return new NextResponse(null, { status: 204, headers: WIDGET_CORS });
}
