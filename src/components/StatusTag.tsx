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
    "bg-[#E63946]/12 text-[#B8202D] border-[#E63946]/35 dark:bg-[#E63946]/20 dark:text-[#FF9AA2] dark:border-[#E63946]/45",
  want_to_read:
    "bg-[#A8DADC]/55 text-[#1D3557] border-[#457B9D]/40 dark:bg-[#457B9D]/35 dark:text-[#F1FAEE] dark:border-[#A8DADC]/40",
  done:
    "bg-[#1D3557]/10 text-[#1D3557] border-[#1D3557]/25 dark:bg-[#F1FAEE]/15 dark:text-[#F1FAEE] dark:border-[#F1FAEE]/25",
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
