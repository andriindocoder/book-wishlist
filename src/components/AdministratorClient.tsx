"use client";

import Link from "next/link";
import {
  Activity,
  BarChart3,
  Eye,
  EyeOff,
  Globe,
  Lock,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import type { AnalyticsSummary } from "@/lib/analytics-store";

interface AdministratorClientProps {
  initialAuthenticated: boolean;
}

const RANGES = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "all", label: "All" },
] as const;

export function AdministratorClient({
  initialAuthenticated,
}: AdministratorClientProps) {
  const { theme, toggleTheme } = useTheme();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("30d");
  const [stats, setStats] = useState<AnalyticsSummary | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const fetchStats = useCallback(
    async (selectedRange: string) => {
      setLoadingStats(true);
      try {
        const res = await fetch(
          `/api/administrator/stats?range=${encodeURIComponent(selectedRange)}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          setAuthenticated(false);
          setStats(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as AnalyticsSummary;
          setStats(data);
        }
      } finally {
        setLoadingStats(false);
      }
    },
    []
  );

  useEffect(() => {
    if (authenticated) {
      fetchStats(range);
    }
  }, [authenticated, range, fetchStats]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/administrator/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setAuthError("Incorrect password. Please try again.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
    } catch {
      setAuthError("Could not reach server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/administrator/auth", { method: "DELETE" });
    setAuthenticated(false);
    setStats(null);
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/pustakaHQ-logo.jpeg"
                alt="PustakaHQ"
                className="w-9 h-9 rounded-xl object-cover border border-light-outline-variant dark:border-dark-outline-variant"
              />
              <div>
                <h1 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  Administrator
                </h1>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  PustakaHQ Analytics
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Password
              </span>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  autoFocus
                  required
                  className="w-full min-h-[46px] pl-3.5 pr-11 py-2 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 p-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </label>

            {authError && (
              <p className="text-xs font-medium text-light-error dark:text-dark-error">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {submitting ? "Verifying..." : "Unlock Dashboard"}
            </button>
          </form>

          <Link
            href="/en"
            className="text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
          >
            Back to PustakaHQ
          </Link>
        </div>
      </div>
    );
  }

  const maxDailyViews = Math.max(
    1,
    ...(stats?.daily.map((d) => d.pageviews) ?? [1])
  );

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/en" className="shrink-0">
            <img
              src="/images/pustakaHQ-logo.jpeg"
              alt="PustakaHQ"
              className="w-9 h-9 rounded-xl object-cover border border-light-outline-variant dark:border-dark-outline-variant"
            />
          </Link>
          <div>
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              PustakaHQ Analytics
            </h1>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Privacy-friendly visitor & action insights
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  range === r.key
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchStats(range)}
            disabled={loadingStats}
            aria-label="Refresh analytics"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingStats ? "animate-spin" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Unique Visitors
          </span>
          <span className="text-2xl font-bold font-mono text-light-on-surface dark:text-dark-on-surface">
            {stats?.uniqueVisitors ?? 0}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            Total Pageviews
          </span>
          <span className="text-2xl font-bold font-mono text-light-on-surface dark:text-dark-on-surface">
            {stats?.totalPageviews ?? 0}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            Today (Visitors / Views)
          </span>
          <span className="text-2xl font-bold font-mono text-light-on-surface dark:text-dark-on-surface">
            {stats?.todayVisitors ?? 0}{" "}
            <span className="text-sm font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
              / {stats?.todayPageviews ?? 0}
            </span>
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Tracked Actions
          </span>
          <span className="text-2xl font-bold font-mono text-light-on-surface dark:text-dark-on-surface">
            {stats?.totalActions ?? 0}
          </span>
        </div>
      </section>

      {/* Daily Traffic Chart */}
      <section className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            Daily Pageviews & Visitors
          </h2>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {stats?.daily.length ?? 0} active days
          </span>
        </div>

        {!stats || stats.daily.length === 0 ? (
          <p className="py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No traffic recorded in this period yet. Visit pages on PustakaHQ to see data appear here.
          </p>
        ) : (
          <div className="flex items-end gap-1.5 h-40 pt-4 overflow-x-auto">
            {stats.daily.map((day) => {
              const heightPct = Math.max(
                6,
                Math.round((day.pageviews / maxDailyViews) * 100)
              );
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.pageviews} views, ${day.visitors} visitors`}
                  className="flex-1 min-w-[20px] flex flex-col items-center gap-1 h-full justify-end group"
                >
                  <span className="text-[10px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                    {day.pageviews}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[32px] rounded-t-md bg-light-primary dark:bg-dark-primary opacity-85 group-hover:opacity-100 transition-all"
                  />
                  <span className="text-[10px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-full">
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Breakdown Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Pages */}
        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            Top Pages
          </h2>
          {!stats || stats.topPages.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No pageviews yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {stats.topPages.map((item) => (
                <div
                  key={item.path}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-mono text-xs truncate text-light-on-surface dark:text-dark-on-surface">
                    {item.path}
                  </span>
                  <span className="font-mono text-xs font-semibold text-light-primary dark:text-dark-primary shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Referrers */}
        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
            <Globe className="w-4 h-4" />
            Top Referrers
          </h2>
          {!stats || stats.topReferrers.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No referrers yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {stats.topReferrers.map((item) => (
                <div
                  key={item.referrer}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate text-light-on-surface dark:text-dark-on-surface">
                    {item.referrer}
                  </span>
                  <span className="font-mono text-xs font-semibold text-light-primary dark:text-dark-primary shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Countries */}
        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
            <Globe className="w-4 h-4" />
            Countries
          </h2>
          {!stats || stats.countries.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No country data yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {stats.countries.map((item) => (
                <div
                  key={item.country}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate text-light-on-surface dark:text-dark-on-surface">
                    {item.country}
                  </span>
                  <span className="font-mono text-xs font-semibold text-light-primary dark:text-dark-primary shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Devices, Browsers, OS & Languages */}
        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
            <Smartphone className="w-4 h-4" />
            Devices, Browsers & OS
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Devices
              </span>
              {stats?.devices.map((d) => (
                <div
                  key={d.device}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-1">
                    {d.device === "Desktop" ? (
                      <Monitor className="w-3 h-3" />
                    ) : (
                      <Smartphone className="w-3 h-3" />
                    )}
                    {d.device}
                  </span>
                  <span className="font-mono font-semibold">{d.count}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Locales
              </span>
              {stats?.locales.map((l) => (
                <div
                  key={l.locale}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="uppercase">{l.locale}</span>
                  <span className="font-mono font-semibold">{l.count}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Browsers
              </span>
              {stats?.browsers.map((b) => (
                <div
                  key={b.browser}
                  className="flex items-center justify-between text-xs"
                >
                  <span>{b.browser}</span>
                  <span className="font-mono font-semibold">{b.count}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                OS
              </span>
              {stats?.oses.map((o) => (
                <div
                  key={o.os}
                  className="flex items-center justify-between text-xs"
                >
                  <span>{o.os}</span>
                  <span className="font-mono font-semibold">{o.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Key Actions */}
        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Key Product Actions
          </h2>
          {!stats || stats.actionCounts.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No actions recorded yet (e.g. book_added, gramedia_autofill).
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {stats.actionCounts.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-mono text-xs text-light-on-surface dark:text-dark-on-surface">
                    {item.name}
                  </span>
                  <span className="font-mono text-xs font-semibold text-light-primary dark:text-dark-primary">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
        <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          Recent Activity
        </h2>
        {!stats || stats.recent.length === 0 ? (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No recent activity yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-medium">Time</th>
                  <th className="py-2 pr-3 font-medium">Event</th>
                  <th className="py-2 pr-3 font-medium">Path</th>
                  <th className="py-2 pr-3 font-medium">Country</th>
                  <th className="py-2 pr-3 font-medium">Referrer</th>
                  <th className="py-2 font-medium">System</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent.map((item, idx) => (
                  <tr
                    key={`${item.ts}-${idx}`}
                    className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 last:border-0"
                  >
                    <td className="py-2 pr-3 font-mono whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {new Date(item.ts).toLocaleString()}
                    </td>
                    <td className="py-2 pr-3 font-mono whitespace-nowrap">
                      {item.name}
                      {item.meta ? ` (${item.meta})` : ""}
                    </td>
                    <td className="py-2 pr-3 font-mono">{item.path}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{item.country}</td>
                    <td className="py-2 pr-3">{item.referrer}</td>
                    <td className="py-2 whitespace-nowrap">
                      {item.device} · {item.browser} · {item.os}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
