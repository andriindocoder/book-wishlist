"use client";

import { useEffect, useState } from "react";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 550);
    const hideTimer = setTimeout(() => setVisible(false), 850);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#1D3557] transition-opacity duration-300 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <img
        src="/images/pustakaHQ-logo.jpeg"
        alt="PustakaHQ"
        className="w-24 h-24 rounded-3xl object-cover border-2 border-[#A8DADC] shadow-lg"
      />
      <span className="font-headline text-2xl font-bold tracking-tight text-[#F1FAEE]">
        PustakaHQ
      </span>
      <span className="w-10 h-1 rounded-full bg-[#E63946]" />
      <span className="text-xs font-medium text-[#A8DADC]">
        Simple, private book wishlist
      </span>
    </div>
  );
}
