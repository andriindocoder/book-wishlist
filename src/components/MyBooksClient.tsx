"use client";

import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  Download,
  Globe,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Star,
  Store,
  Sun,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookCover } from "@/components/BookCover";
import { useBooks } from "@/components/BooksProvider";
import { StatusTag } from "@/components/StatusTag";
import { useTheme } from "@/components/ThemeProvider";
import { formatTemplate, type Dictionary, type Locale } from "@/i18n";
import {
  isPwaInstallable,
  promptPwaInstall,
  subscribePwaInstall,
} from "@/lib/pwa";
import { CURRENCIES, formatPrice, getTodayDateString } from "@/lib/stores";
import type { BookLanguage, BookStatus } from "@/types/book";

type SortOption =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "title_asc"
  | "rating_desc";

interface MyBooksClientProps {
  locale: Locale;
  dict: Dictionary;
}

const TABS: BookStatus[] = ["want_to_buy", "want_to_read", "done"];

export function MyBooksClient({ locale, dict }: MyBooksClientProps) {
  const { theme, toggleTheme } = useTheme();
  const {
    books,
    currency,
    setCurrency,
    loading,
    syncing,
    isOffline,
    user,
    isAdmin,
    firebaseReady,
    updateBook,
    signIn,
    signOut,
    exportJson,
    importJson,
  } = useBooks();

  const [statusFilter, setStatusFilter] = useState<"all" | BookStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [authorFilter, setAuthorFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState<"all" | Exclude<BookLanguage, "">>("all");
  const [storeFilter, setStoreFilter] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const otherLocale: Locale = locale === "id" ? "en" : "id";

  useEffect(() => {
    setCanInstallPwa(isPwaInstallable());
    return subscribePwaInstall(() => {
      setCanInstallPwa(isPwaInstallable());
    });
  }, []);

  const uniqueAuthors = useMemo(() => {
    const set = new Set<string>();
    for (const b of books) {
      const a = b.author.trim();
      if (a) set.add(a);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [books]);

  const uniqueStores = useMemo(() => {
    const set = new Set<string>();
    for (const b of books) {
      const s = b.store.trim();
      if (s) set.add(s);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [books]);

  const activeFilterCount =
    (sortBy !== "newest" ? 1 : 0) +
    (authorFilter ? 1 : 0) +
    (languageFilter !== "all" ? 1 : 0) +
    (storeFilter ? 1 : 0);

  const hasSearchOrAdvancedFilters =
    Boolean(searchQuery.trim()) || activeFilterCount > 0;

  function resetAdvancedFilters() {
    setSortBy("newest");
    setAuthorFilter("");
    setLanguageFilter("all");
    setStoreFilter("");
  }

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = books.filter((book) => {
      if (statusFilter !== "all" && book.status !== statusFilter) return false;
      if (authorFilter && book.author.trim() !== authorFilter) return false;
      if (languageFilter !== "all" && book.language !== languageFilter) {
        return false;
      }
      if (storeFilter && book.store.trim() !== storeFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)
      );
    });

    if (sortBy === "newest") return list;

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") {
        if (a.priceIdr == null && b.priceIdr == null) return 0;
        if (a.priceIdr == null) return 1;
        if (b.priceIdr == null) return -1;
        return a.priceIdr - b.priceIdr;
      }
      if (sortBy === "price_desc") {
        if (a.priceIdr == null && b.priceIdr == null) return 0;
        if (a.priceIdr == null) return 1;
        if (b.priceIdr == null) return -1;
        return b.priceIdr - a.priceIdr;
      }
      if (sortBy === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === "rating_desc") {
        const ra = a.rating ?? null;
        const rb = b.rating ?? null;
        if (ra == null && rb == null) return 0;
        if (ra == null) return 1;
        if (rb == null) return -1;
        return rb - ra;
      }
      return 0;
    });
  }, [
    books,
    statusFilter,
    searchQuery,
    authorFilter,
    languageFilter,
    storeFilter,
    sortBy,
  ]);

  async function handleImportChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = await importJson(text);
      setStatusMessage(formatTemplate(dict.account.importSuccess, { count }));
    } catch {
      setStatusMessage(dict.account.importError);
    } finally {
      e.target.value = "";
    }
  }

  async function handleInstallClick() {
    const result = await promptPwaInstall();
    if (result === "ios_instructions") {
      setIosHint(true);
    }
  }

  async function handleCycleStatus(
    id: string,
    current: BookStatus,
    existingBoughtDate?: string,
    existingReadDate?: string
  ) {
    const idx = TABS.indexOf(current);
    const next = TABS[(idx + 1) % TABS.length];
    const today = getTodayDateString();
    const patch: {
      status: BookStatus;
      boughtDate?: string;
      readDate?: string;
    } = { status: next };

    if (next === "want_to_read" && !existingBoughtDate) {
      patch.boughtDate = today;
    } else if (next === "done" && !existingReadDate) {
      patch.readDate = today;
    }
    await updateBook(id, patch);
  }

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto px-5 pt-4 pb-24 gap-5">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3">
        <Link href={`/${locale}`} className="flex items-center gap-2.5">
          <img
            src="/images/pustakaHQ-logo.jpeg"
            alt={dict.app.name}
            className="w-8 h-8 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
          />
          <h1 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {dict.nav.myBooks}
          </h1>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dict.nav.toggleTheme}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            {theme === "dark" ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusMessage(null);
              setMenuOpen(true);
            }}
            aria-label={dict.nav.menu}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Offline Banner */}
      {isOffline && (
        <div className="px-3.5 py-2.5 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-medium flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{dict.books.offlineNotice}</span>
        </div>
      )}

      {/* Search Box + Collapsible Filter Toggle */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <label className="flex-1 min-w-0 relative flex items-center">
            <span className="sr-only">{dict.books.searchPlaceholder}</span>
            <Search
              className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={dict.books.searchPlaceholder}
              className="w-full min-h-[48px] pl-11 pr-4 py-2.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant text-base focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            aria-label={dict.books.filterToggle}
            title={dict.books.filterToggle}
            className={`relative inline-flex items-center justify-center min-w-[48px] h-[48px] px-3 rounded-xl border transition-colors shrink-0 ${
              filtersOpen || activeFilterCount > 0
                ? "bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container"
                : "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            }`}
          >
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
            {activeFilterCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-bold leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dict.books.sortBy}
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                >
                  <option value="newest">{dict.books.sortOptions.newest}</option>
                  <option value="price_asc">{dict.books.sortOptions.price_asc}</option>
                  <option value="price_desc">{dict.books.sortOptions.price_desc}</option>
                  <option value="title_asc">{dict.books.sortOptions.title_asc}</option>
                  <option value="rating_desc">{dict.books.sortOptions.rating_desc}</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dict.books.filterAuthor}
                </span>
                <select
                  value={authorFilter}
                  onChange={(e) => setAuthorFilter(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                >
                  <option value="">{dict.books.allAuthors}</option>
                  {uniqueAuthors.map((author) => (
                    <option key={author} value={author}>
                      {author}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5 items-end">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dict.books.filterStore}
                </span>
                <select
                  value={storeFilter}
                  onChange={(e) => setStoreFilter(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                >
                  <option value="">{dict.books.allStores}</option>
                  {uniqueStores.map((store) => (
                    <option key={store} value={store}>
                      {store}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dict.books.filterLanguage}
                </span>
                <div className="flex items-center gap-1.5 min-h-[40px]">
                  {(
                    [
                      { key: "all", label: dict.books.allLanguages },
                      { key: "id", label: "ID" },
                      { key: "en", label: "EN" },
                    ] as const
                  ).map((opt) => {
                    const active = languageFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setLanguageFilter(opt.key)}
                        className={`flex-1 min-h-[40px] px-2 rounded-xl text-xs font-medium border transition-colors ${
                          active
                            ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                            : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAdvancedFilters}
                className="self-end inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.books.resetFilters}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Tag Filters */}
      <div
        role="group"
        aria-label={dict.nav.myBooks}
        className="flex items-center gap-2 overflow-x-auto py-0.5"
      >
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors ${
            statusFilter === "all"
              ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
              : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant"
          }`}
        >
          {dict.books.filterAll}
        </button>
        {TABS.map((status) => {
          const selected = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === status ? "all" : status))
              }
              className="rounded-full shrink-0 transition-opacity hover:opacity-95"
            >
              <StatusTag
                status={status}
                label={dict.books.tabs[status]}
                size="md"
                selected={selected}
              />
            </button>
          );
        })}
      </div>

      {/* Book List */}
      <main className="flex-1 flex flex-col gap-3">
        {loading ? (
          <div className="py-12 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.books.syncing}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-3">
            <BookOpen
              className="w-8 h-8 text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-60"
              aria-hidden="true"
            />
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {hasSearchOrAdvancedFilters
                ? dict.books.emptySearch
                : dict.books.emptyTab}
            </p>
            {hasSearchOrAdvancedFilters ? (
              activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAdvancedFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-sm font-medium border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{dict.books.resetFilters}</span>
                </button>
              )
            ) : (
              <Link
                href={`/${locale}/add`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-medium"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{dict.books.emptyCta}</span>
              </Link>
            )}
          </div>
        ) : (
          filteredBooks.map((book) => {
            const priceLabel = formatPrice(book.priceIdr, currency);
            const metaParts = [priceLabel, book.store].filter(Boolean);
            return (
              <div
                key={book.id}
                className="w-full p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-3.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
              >
                <Link
                  href={`/${locale}/books/${book.id}`}
                  className="shrink-0"
                >
                  <BookCover
                    src={book.coverUrl}
                    alt={book.title}
                    className="w-14 h-20"
                  />
                </Link>

                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <Link
                    href={`/${locale}/books/${book.id}`}
                    className="flex items-start justify-between gap-2"
                  >
                    <h2 className="font-title text-base font-semibold leading-snug text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                      {book.title}
                    </h2>
                    <ChevronRight
                      className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  </Link>

                  {book.author && (
                    <Link
                      href={`/${locale}/books/${book.id}`}
                      className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate"
                    >
                      {book.author}
                    </Link>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      {metaParts.length > 0 && (
                        <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums">
                          {metaParts.join(" · ")}
                        </span>
                      )}
                      {book.status === "done" && book.rating && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-xs font-medium text-[#E63946] shrink-0">
                          <Star className="w-3 h-3 fill-[#E63946]" aria-hidden="true" />
                          <span>{book.rating}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      {book.language && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                          {book.language}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleCycleStatus(
                            book.id,
                            book.status,
                            book.boughtDate,
                            book.readDate
                          )
                        }
                        title={
                          locale === "id"
                            ? "Ketuk untuk ubah status"
                            : "Tap to change status"
                        }
                        aria-label={
                          locale === "id"
                            ? `Ubah status ${book.title}`
                            : `Change status for ${book.title}`
                        }
                        className="rounded-full active:scale-95 transition-transform hover:opacity-90"
                      >
                        <StatusTag
                          status={book.status}
                          label={dict.books.tabs[book.status]}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* Bottom Sticky Add Button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-light-surface via-light-surface/95 to-transparent dark:from-dark-surface dark:via-dark-surface/95 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto">
          <Link
            href={`/${locale}/add`}
            className="w-full min-h-[52px] px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-base flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>{dict.books.addButton}</span>
          </Link>
        </div>
      </div>

      {/* Account & Data Drawer Modal */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.nav.menu}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                {dict.app.name}
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label={dict.nav.close}
                className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Auth Status */}
            <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {user
                  ? formatTemplate(dict.account.signedInAs, {
                      name: user.displayName || user.email || "Google",
                    })
                  : firebaseReady
                    ? dict.account.guestMode
                    : dict.account.firebaseNotConfigured}
              </p>

              {syncing && (
                <p className="text-xs text-light-primary dark:text-dark-primary">
                  {dict.books.syncing}
                </p>
              )}

              {firebaseReady &&
                (user ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>{dict.account.signOut}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await signIn();
                        setMenuOpen(false);
                      } catch {
                        // Ignore popup cancelled
                      }
                    }}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>{dict.account.signInGoogle}</span>
                  </button>
                ))}
            </div>

            {/* Admin Stores Link */}
            {isAdmin && (
              <Link
                href={`/${locale}/admin/stores`}
                onClick={() => setMenuOpen(false)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Store className="w-4 h-4" aria-hidden="true" />
                <span>Manage Online Stores (Admin)</span>
              </Link>
            )}

            {/* JSON Import / Export */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={exportJson}
                className="min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{dict.account.exportJson}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{dict.account.importJson}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportChange}
                className="hidden"
              />
            </div>

            {statusMessage && (
              <p className="text-xs text-center font-medium text-light-primary dark:text-dark-primary">
                {statusMessage}
              </p>
            )}

            {/* Currency Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {locale === "id" ? "Mata uang" : "Currency"}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CURRENCIES.map((c) => {
                  const selected = currency === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setCurrency(c.code)}
                      className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium border transition-colors ${
                        selected
                          ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                          : "bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                      }`}
                    >
                      {c.symbol} {c.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Install PWA & Language */}
            <div className="flex flex-col gap-2">
              {canInstallPwa && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-sm font-medium flex items-center justify-center gap-2"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>{dict.books.installApp}</span>
                </button>
              )}

              {iosHint && (
                <p className="text-xs text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dict.books.iosInstallHint}
                </p>
              )}

              <Link
                href={`/${otherLocale}/books`}
                onClick={() => setMenuOpen(false)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
                <span>{dict.nav.switchLanguage}</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
