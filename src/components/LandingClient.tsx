"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Globe,
  Moon,
  Search,
  Sun,
  WifiOff,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useBooks } from "@/components/BooksProvider";
import { useTheme } from "@/components/ThemeProvider";
import { formatTemplate, type Dictionary, type Locale } from "@/i18n";

interface LandingClientProps {
  locale: Locale;
  dict: Dictionary;
}

export function LandingClient({ locale, dict }: LandingClientProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { user, firebaseReady, signIn } = useBooks();
  const [signingIn, setSigningIn] = useState(false);

  const otherLocale: Locale = locale === "id" ? "en" : "id";

  async function handleGoogleSignIn() {
    if (!firebaseReady) {
      router.push(`/${locale}/books`);
      return;
    }
    setSigningIn(true);
    try {
      await signIn();
      router.push(`/${locale}/books`);
    } catch {
      // Popup closed or blocked
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto px-5 py-5 gap-8">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/pustakaHQ-logo.jpeg"
            alt={dict.app.name}
            className="w-8 h-8 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
          />
          <span className="font-headline text-xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            {dict.app.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/${otherLocale}`}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
            aria-label={dict.nav.switchLanguage}
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>{otherLocale.toUpperCase()}</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dict.nav.toggleTheme}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col gap-7">
        <section className="flex flex-col gap-4">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-medium">
            {dict.landing.badge}
          </span>

          <h1 className="font-headline text-[30px] leading-[38px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            {dict.landing.heroTitle}
          </h1>

          <p className="text-base leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.landing.heroSubtitle}
          </p>

          <div className="flex flex-col gap-3 pt-2">
            <Link
              href={`/${locale}/books`}
              className="w-full min-h-[52px] px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-base flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
            >
              <span>
                {user
                  ? formatTemplate(dict.landing.continueSignedIn, {
                      name: user.displayName || user.email || "User",
                    })
                  : dict.landing.startWithoutLogin}
              </span>
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </Link>

            {!user && firebaseReady && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="w-full min-h-[48px] px-5 py-3 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-medium text-sm flex items-center justify-center gap-2.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors disabled:opacity-60"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{dict.landing.signInGoogle}</span>
              </button>
            )}

            <p className="text-xs text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {user ? dict.landing.syncNote : dict.landing.startHint}
            </p>
          </div>
        </section>

        {/* Preview Card matching Stitch design */}
        <section
          aria-label={dict.landing.previewTitle}
          className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {dict.landing.previewTitle}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-medium">
              {dict.books.tabs.want_to_buy}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-3.5">
            <img
              src="/images/image_1.png"
              alt="Laut Bercerita"
              className="w-12 h-[68px] object-cover rounded-md border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
            />
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              <p className="font-title font-semibold text-sm text-light-on-surface dark:text-dark-on-surface truncate">
                Laut Bercerita
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Leila S. Chudori
              </p>
              <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums mt-0.5">
                Rp 115.000 · Gramedia
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-3.5">
            <img
              src="/images/image_2.png"
              alt="Bumi Manusia"
              className="w-12 h-[68px] object-cover rounded-md border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
            />
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              <p className="font-title font-semibold text-sm text-light-on-surface dark:text-dark-on-surface truncate">
                Bumi Manusia
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Pramoedya Ananta Toer
              </p>
              <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums mt-0.5">
                Rp 129.000 · Tokopedia
              </span>
            </div>
          </div>
        </section>

        {/* Feature summary */}
        <section className="grid grid-cols-1 gap-3 pb-4">
          <div className="p-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-3">
            <Zap
              className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-title font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">
                {dict.landing.features.fast.title}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
                {dict.landing.features.fast.desc}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-3">
            <Search
              className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-title font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">
                {dict.landing.features.prices.title}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
                {dict.landing.features.prices.desc}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-3">
            <WifiOff
              className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-title font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">
                {dict.landing.features.offline.title}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
                {dict.landing.features.offline.desc}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
