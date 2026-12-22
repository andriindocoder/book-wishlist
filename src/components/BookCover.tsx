"use client";

import { BookOpen } from "lucide-react";
import { useState } from "react";

interface BookCoverProps {
  src?: string;
  alt: string;
  className?: string;
}

export function BookCover({ src, alt, className = "w-14 h-20" }: BookCoverProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`${className} rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0`}
      >
        <BookOpen className="w-5 h-5 opacity-60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} object-cover rounded-md border border-light-outline-variant dark:border-dark-outline-variant shrink-0 bg-light-surface-container dark:bg-dark-surface-container`}
    />
  );
}
