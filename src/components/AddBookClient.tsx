"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Search } from "lucide-react";
import { useState } from "react";
import { BookCover } from "@/components/BookCover";
import { useBooks } from "@/components/BooksProvider";
import type { Dictionary, Locale } from "@/i18n";
import { getTodayDateString } from "@/lib/stores";
import type { BookLanguage, BookStatus, OpenLibrarySearchItem } from "@/types/book";

interface AddBookClientProps {
  locale: Locale;
  dict: Dictionary;
}

const STATUSES: BookStatus[] = ["want_to_buy", "want_to_read", "done"];

export function AddBookClient({ locale, dict }: AddBookClientProps) {
  const router = useRouter();
  const { addBook, currency } = useBooks();

  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<OpenLibrarySearchItem[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isbn, setIsbn] = useState("");
  const [openLibraryKey, setOpenLibraryKey] = useState("");
  const [language, setLanguage] = useState<BookLanguage>("");
  const [status, setStatus] = useState<BookStatus>("want_to_buy");
  const [note, setNote] = useState("");
  const [priceText, setPriceText] = useState("");
  const [store, setStore] = useState("");
  const [priceDate, setPriceDate] = useState("");

  const [saving, setSaving] = useState(false);
  const [titleError, setTitleError] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      if (/^https?:\/\/(?:www\.)?gramedia\.com\/products\//i.test(trimmed)) {
        const res = await fetch(
          `/api/books/gramedia?url=${encodeURIComponent(trimmed)}`
        );
        if (!res.ok) {
          setSearchError(dict.add.searchError);
          setResults([]);
          return;
        }
        const data = (await res.json()) as {
          title?: string;
          author?: string;
          coverUrl?: string;
          description?: string;
          priceIdr?: number | null;
          store?: string;
          isbn?: string;
          language?: BookLanguage;
        };
        if (data.title) setTitle(data.title);
        if (data.author) setAuthor(data.author);
        if (data.coverUrl) setCoverUrl(data.coverUrl);
        if (data.description) setDescription(data.description);
        if (data.isbn) setIsbn(data.isbn);
        if (data.language) setLanguage(data.language);
        if (typeof data.priceIdr === "number" && data.priceIdr > 0) {
          setPriceText(String(data.priceIdr));
          if (!priceDate) setPriceDate(getTodayDateString());
        }
        if (data.store) setStore(data.store);
        setTitleError(false);
        setResults([]);
        setHasSearched(false);
        return;
      }

      const res = await fetch(
        `/api/books/search?q=${encodeURIComponent(trimmed)}`
      );
      if (!res.ok) {
        setSearchError(dict.add.searchError);
        setResults([]);
        return;
      }
      const data = (await res.json()) as { items?: OpenLibrarySearchItem[] };
      setResults(Array.isArray(data.items) ? data.items : []);
    } catch {
      setSearchError(dict.add.searchError);
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function handlePickResult(item: OpenLibrarySearchItem) {
    setTitle(item.title);
    setAuthor(item.author);
    setCoverUrl(item.coverUrl);
    setIsbn(item.isbn);
    setOpenLibraryKey(item.key);
    setDescription("");
    setTitleError(false);
    setResults([]);
    setHasSearched(false);

    if (item.key) {
      setLoadingDetails(true);
      try {
        const res = await fetch(
          `/api/books/details?key=${encodeURIComponent(item.key)}`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            description?: string;
            coverUrl?: string;
          };
          if (data.description) {
            setDescription(data.description);
          }
          if (!item.coverUrl && data.coverUrl) {
            setCoverUrl(data.coverUrl);
          }
        }
      } catch {
        // Ignore; user can type description manually
      } finally {
        setLoadingDetails(false);
      }
    }
  }

  function handlePriceChange(val: string) {
    setPriceText(val);
    if (val.trim() && !priceDate) {
      setPriceDate(getTodayDateString());
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }

    setSaving(true);
    try {
      const numericPrice = priceText.trim()
        ? Number(priceText.replace(/[^\d]/g, ""))
        : null;
      const validPrice =
        numericPrice !== null && Number.isFinite(numericPrice) && numericPrice >= 0
          ? numericPrice
          : null;

      const today = getTodayDateString();
      await addBook({
        title: title.trim(),
        author: author.trim(),
        description: description.trim(),
        coverUrl: coverUrl.trim(),
        isbn: isbn.trim(),
        openLibraryKey: openLibraryKey.trim(),
        language,
        status,
        note: note.trim(),
        priceIdr: validPrice,
        store: store.trim(),
        priceDate: validPrice !== null ? priceDate || today : priceDate,
        boughtDate: status === "want_to_read" || status === "done" ? today : "",
        readDate: status === "done" ? today : "",
      });

      router.push(`/${locale}/books`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto px-5 py-4 gap-5">
      {/* Header */}
      <header className="flex items-center gap-3">
        <Link
          href={`/${locale}/books`}
          aria-label={dict.nav.back}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <h1 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
          {dict.add.title}
        </h1>
      </header>

      {/* Open Library Search */}
      <section className="flex flex-col gap-3">
        <form onSubmit={handleSearch} className="flex flex-col gap-2">
          <label
            htmlFor="ol-search"
            className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface"
          >
            {dict.add.searchLabel}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1 flex items-center">
              <Search
                className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ol-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={dict.add.searchPlaceholder}
                className="w-full min-h-[48px] pl-10 pr-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="min-h-[48px] px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <span>{dict.add.searchButton}</span>
              )}
            </button>
          </div>
        </form>

        {searching && (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.add.searching}
          </p>
        )}

        {searchError && (
          <p className="text-xs text-light-error dark:text-dark-error">
            {searchError}
          </p>
        )}

        {hasSearched && !searching && !searchError && results.length === 0 && (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.add.noResults}
          </p>
        )}

        {results.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dict.add.resultsHeading}
            </p>
            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-0.5">
              {results.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handlePickResult(item)}
                  className="w-full p-2.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
                >
                  <BookCover
                    src={item.coverUrl}
                    alt={item.title}
                    className="w-10 h-14"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {[item.author, item.firstPublishYear]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Manual / Autofilled Form */}
      <form onSubmit={handleSave} className="flex flex-col gap-4 pb-8">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            {dict.add.manualHeading}
          </h2>
          {loadingDetails && (
            <span className="text-xs text-light-primary dark:text-dark-primary flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
              {dict.add.loadingDetails}
            </span>
          )}
        </div>

        {/* Status Pills */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.add.fields.status}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-medium border transition-colors ${
                  status === s
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                    : "bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                }`}
              >
                {dict.books.tabs[s]}
              </button>
            ))}
          </div>
        </div>

        {/* Book Edition Language */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.add.fields.language}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(["id", "en"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() =>
                  setLanguage((prev) => (prev === lang ? "" : lang))
                }
                className={`min-h-[42px] px-3 rounded-xl text-xs font-medium border transition-colors ${
                  language === lang
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                    : "bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                }`}
              >
                {lang === "id" ? dict.add.fields.langId : dict.add.fields.langEn}
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="book-title"
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {dict.add.fields.title} *
          </label>
          <input
            id="book-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (e.target.value.trim()) setTitleError(false);
            }}
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-base focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
          {titleError && (
            <p className="text-xs text-light-error dark:text-dark-error">
              {dict.add.fields.titleRequired}
            </p>
          )}
        </div>

        {/* Author */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="book-author"
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {dict.add.fields.author}
          </label>
          <input
            id="book-author"
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-base focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
        </div>

        {/* Cover URL + Preview */}
        <div className="flex items-end gap-3">
          <div className="flex-1 flex flex-col gap-1.5">
            <label
              htmlFor="book-cover"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {dict.add.fields.coverUrl}
            </label>
            <input
              id="book-cover"
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>
          <BookCover
            src={coverUrl}
            alt={title || dict.add.fields.coverPreview}
            className="w-12 h-[68px]"
          />
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="book-desc"
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {dict.add.fields.description}
          </label>
          <textarea
            id="book-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
        </div>

        {/* Note */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="book-note"
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {dict.add.fields.note}
          </label>
          <input
            id="book-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={dict.add.fields.notePlaceholder}
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
        </div>

        {/* Optional Price / Store / Date */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="book-price"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {locale === "id" ? `Harga (${currency})` : `Price (${currency})`}
            </label>
            <input
              id="book-price"
              type="number"
              inputMode="numeric"
              min={0}
              value={priceText}
              onChange={(e) => handlePriceChange(e.target.value)}
              placeholder="115000"
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="book-store"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {dict.add.fields.store}
            </label>
            <input
              id="book-store"
              type="text"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              placeholder="Gramedia"
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[52px] mt-2 px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-base flex items-center justify-center hover:opacity-95 transition-opacity disabled:opacity-60"
        >
          {saving ? dict.add.saving : dict.add.saveButton}
        </button>
      </form>
    </div>
  );
}
