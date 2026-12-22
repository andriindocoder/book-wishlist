"use client";

import { BookCheck, Check, ShoppingBag } from "lucide-react";
import type { BookStatus } from "@/types/book";

interface StatusTagProps {
  status: BookStatus;
  label: string;
  size?: "sm" | "md";
}

const STATUS_STYLES: Record<BookStatus, string> = {
  want_to_buy:
    "bg-amber-100 text-amber-900 border-amber-300/80 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800/70",
  want_to_read:
    "bg-emerald-100 text-emerald-900 border-emerald-300/80 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800/70",
  done:
    "bg-slate-200/80 text-slate-800 border-slate-300 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700",
};

export function StatusTag({ status, label, size = "sm" }: StatusTagProps) {
  const Icon =
    status === "want_to_buy"
      ? ShoppingBag
      : status === "want_to_read"
        ? BookCheck
        : Check;

  const sizeClass =
    size === "sm"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium whitespace-nowrap ${sizeClass} ${STATUS_STYLES[status]}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
