"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

function detectLocaleFromPath(pathname: string): string {
  if (pathname === "/en" || pathname.startsWith("/en/")) return "en";
  if (pathname === "/id" || pathname.startsWith("/id/")) return "id";
  return "other";
}

function sendAnalyticsPayload(payload: {
  type: "pageview" | "event";
  name: string;
  path: string;
  referrer?: string;
  locale?: string;
  meta?: string;
}) {
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/track", blob)) {
        return;
      }
    }
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore analytics errors
  }
}

export function trackAnalyticsEvent(name: string, meta?: string) {
  if (typeof window === "undefined") return;
  const pathname = window.location.pathname || "/";
  if (pathname.startsWith("/administrator")) return;

  sendAnalyticsPayload({
    type: "event",
    name,
    path: pathname,
    referrer: document.referrer || "",
    locale: detectLocaleFromPath(pathname),
    meta,
  });
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<string>("");

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/administrator") || pathname.startsWith("/api")) {
      return;
    }
    if (lastTrackedRef.current === pathname) return;
    lastTrackedRef.current = pathname;

    sendAnalyticsPayload({
      type: "pageview",
      name: "pageview",
      path: pathname,
      referrer: document.referrer || "",
      locale: detectLocaleFromPath(pathname),
    });
  }, [pathname]);

  return null;
}
