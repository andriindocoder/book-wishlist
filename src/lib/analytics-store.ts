import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export type AnalyticsEventType = "pageview" | "event";

export interface AnalyticsRecord {
  ts: string;
  type: AnalyticsEventType;
  name: string;
  path: string;
  referrer: string;
  device: "Mobile" | "Desktop" | "Tablet";
  browser?: string;
  os?: string;
  country?: string;
  locale: string;
  visitorHash: string;
  meta?: string;
}

export interface AnalyticsSummary {
  range: string;
  totalPageviews: number;
  uniqueVisitors: number;
  todayPageviews: number;
  todayVisitors: number;
  totalActions: number;
  actionCounts: { name: string; count: number }[];
  daily: { date: string; pageviews: number; visitors: number }[];
  topPages: { path: string; count: number }[];
  topReferrers: { referrer: string; count: number }[];
  countries: { country: string; count: number }[];
  browsers: { browser: string; count: number }[];
  oses: { os: string; count: number }[];
  devices: { device: string; count: number }[];
  locales: { locale: string; count: number }[];
  recent: {
    ts: string;
    type: AnalyticsEventType;
    name: string;
    path: string;
    referrer: string;
    country: string;
    device: string;
    browser: string;
    os: string;
    locale: string;
    meta?: string;
  }[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const LOG_FILE = path.join(DATA_DIR, "analytics.jsonl");

const BOT_PATTERN =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|lighthouse|headless|curl|wget|python-requests|go-http-client/i;

export function isBotUserAgent(ua: string): boolean {
  if (!ua) return true;
  return BOT_PATTERN.test(ua);
}

export function detectDevice(ua: string): "Mobile" | "Desktop" | "Tablet" {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(lower)) {
    return "Tablet";
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(lower)) {
    return "Mobile";
  }
  return "Desktop";
}

export function detectBrowser(ua: string): string {
  if (!ua) return "Other";
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios/i.test(ua) && !/edg/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) return "Safari";
  return "Other";
}

export function detectOS(ua: string): string {
  if (!ua) return "Other";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/windows/i.test(ua)) return "Windows";
  if (/macintosh|mac os x/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Other";
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export function normalizeCountry(rawCode: string | null): string {
  if (!rawCode) return "Unknown";
  const code = rawCode.trim().toUpperCase();
  if (!code || code === "XX" || code === "T1") return "Unknown";
  try {
    const name = regionNames.of(code);
    return name ? `${name} (${code})` : code;
  } catch {
    return code;
  }
}

export function normalizeReferrer(raw: string): string {
  if (!raw) return "Direct";
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (!host || host === "book-wishlist.appcentrum.com" || host === "localhost") {
      return "Direct";
    }
    return host;
  } catch {
    return "Direct";
  }
}

export function makeVisitorHash(ip: string, ua: string, dateKey: string): string {
  const secret =
    process.env.ADMINISTRATOR_PASSWORD || "bookwishlistpassword";
  return crypto
    .createHash("sha256")
    .update(`${ip}|${ua}|${dateKey}|${secret}`)
    .digest("hex")
    .slice(0, 16);
}

export async function appendAnalyticsRecord(
  record: AnalyticsRecord
): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.appendFile(LOG_FILE, `${JSON.stringify(record)}\n`, "utf8");
}

async function readAllRecords(): Promise<AnalyticsRecord[]> {
  try {
    const raw = await fs.readFile(LOG_FILE, "utf8");
    const records: AnalyticsRecord[] = [];
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        records.push(JSON.parse(trimmed) as AnalyticsRecord);
      } catch {
        // skip malformed line
      }
    }
    return records;
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

function getCutoffDate(range: string): Date | null {
  const now = new Date();
  if (range === "7d") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (range === "30d") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  if (range === "90d") {
    return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  }
  return null;
}

export async function getAnalyticsSummary(
  range = "30d"
): Promise<AnalyticsSummary> {
  const all = await readAllRecords();
  const cutoff = getCutoffDate(range);
  const filtered = cutoff
    ? all.filter((r) => new Date(r.ts).getTime() >= cutoff.getTime())
    : all;

  const todayKey = new Date().toISOString().slice(0, 10);
  const uniqueSet = new Set<string>();
  const todayUniqueSet = new Set<string>();

  let totalPageviews = 0;
  let todayPageviews = 0;
  let totalActions = 0;

  const dailyMap = new Map<
    string,
    { pageviews: number; visitors: Set<string> }
  >();
  const pageCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const browserCounts = new Map<string, number>();
  const osCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const localeCounts = new Map<string, number>();
  const actionCounts = new Map<string, number>();

  for (const r of filtered) {
    const day = r.ts.slice(0, 10);
    uniqueSet.add(r.visitorHash);
    if (day === todayKey) {
      todayUniqueSet.add(r.visitorHash);
    }

    if (!dailyMap.has(day)) {
      dailyMap.set(day, { pageviews: 0, visitors: new Set() });
    }
    const dayEntry = dailyMap.get(day)!;
    dayEntry.visitors.add(r.visitorHash);

    if (r.type === "pageview") {
      totalPageviews += 1;
      dayEntry.pageviews += 1;
      if (day === todayKey) {
        todayPageviews += 1;
      }

      pageCounts.set(r.path, (pageCounts.get(r.path) ?? 0) + 1);
      referrerCounts.set(
        r.referrer || "Direct",
        (referrerCounts.get(r.referrer || "Direct") ?? 0) + 1
      );
      const c = r.country || "Unknown";
      countryCounts.set(c, (countryCounts.get(c) ?? 0) + 1);
      const b = r.browser || "Other";
      browserCounts.set(b, (browserCounts.get(b) ?? 0) + 1);
      const o = r.os || "Other";
      osCounts.set(o, (osCounts.get(o) ?? 0) + 1);
      deviceCounts.set(r.device, (deviceCounts.get(r.device) ?? 0) + 1);
      const loc = r.locale || "other";
      localeCounts.set(loc, (localeCounts.get(loc) ?? 0) + 1);
    } else {
      totalActions += 1;
      actionCounts.set(r.name, (actionCounts.get(r.name) ?? 0) + 1);
    }
  }

  const daily = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, val]) => ({
      date,
      pageviews: val.pageviews,
      visitors: val.visitors.size,
    }));

  const sortDesc = <K extends string>(
    map: Map<string, number>,
    keyName: K,
    limit = 10
  ) =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([k, count]) => ({ [keyName]: k, count }) as Record<K, string> & { count: number });

  const recent = [...filtered]
    .slice(-25)
    .reverse()
    .map((r) => ({
      ts: r.ts,
      type: r.type,
      name: r.name,
      path: r.path,
      referrer: r.referrer,
      country: r.country || "Unknown",
      device: r.device,
      browser: r.browser || "Other",
      os: r.os || "Other",
      locale: r.locale,
      meta: r.meta,
    }));

  return {
    range,
    totalPageviews,
    uniqueVisitors: uniqueSet.size,
    todayPageviews,
    todayVisitors: todayUniqueSet.size,
    totalActions,
    actionCounts: sortDesc(actionCounts, "name", 10),
    daily,
    topPages: sortDesc(pageCounts, "path", 10),
    topReferrers: sortDesc(referrerCounts, "referrer", 10),
    countries: sortDesc(countryCounts, "country", 10),
    browsers: sortDesc(browserCounts, "browser", 8),
    oses: sortDesc(osCounts, "os", 8),
    devices: sortDesc(deviceCounts, "device", 5),
    locales: sortDesc(localeCounts, "locale", 5),
    recent,
  };
}
