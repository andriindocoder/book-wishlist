import { NextRequest, NextResponse } from "next/server";
import {
  appendAnalyticsRecord,
  detectBrowser,
  detectDevice,
  detectOS,
  isBotUserAgent,
  makeVisitorHash,
  normalizeCountry,
  normalizeReferrer,
  type AnalyticsEventType,
} from "@/lib/analytics-store";

export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (isBotUserAgent(ua)) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const body = (await req.json().catch(() => null)) as {
      type?: AnalyticsEventType;
      name?: string;
      path?: string;
      referrer?: string;
      locale?: string;
      meta?: string;
    } | null;

    if (!body || !body.path) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const cleanPath = String(body.path).slice(0, 200);
    if (cleanPath.startsWith("/administrator") || cleanPath.startsWith("/api")) {
      return NextResponse.json({ ok: true, skipped: "excluded" });
    }

    const forwarded = req.headers.get("x-forwarded-for") || "";
    const ip =
      forwarded.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    const now = new Date();
    const dateKey = now.toISOString().slice(0, 10);
    const countryHeader =
      req.headers.get("cf-ipcountry") ||
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("x-country-code");

    await appendAnalyticsRecord({
      ts: now.toISOString(),
      type: body.type === "event" ? "event" : "pageview",
      name: String(body.name || "pageview").slice(0, 64),
      path: cleanPath,
      referrer: normalizeReferrer(String(body.referrer || "")),
      device: detectDevice(ua),
      browser: detectBrowser(ua),
      os: detectOS(ua),
      country: normalizeCountry(countryHeader),
      locale: String(body.locale || "other").slice(0, 16),
      visitorHash: makeVisitorHash(ip, ua, dateKey),
      meta: body.meta ? String(body.meta).slice(0, 100) : undefined,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Analytics track error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
