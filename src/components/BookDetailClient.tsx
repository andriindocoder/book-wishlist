"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { BookCover } from "@/components/BookCover";
import { useBooks } from "@/components/BooksProvider";
import { StatusTag } from "@/components/StatusTag";
import { formatTemplate, type Dictionary, type Locale } from "@/i18n";
import {
  buildStoreSearchUrl,
  formatPrice,
  getTodayDateString,
} from "@/lib/stores";
import type { BookLanguage, BookStatus } from "@/types/book";

interface BookDetailClientProps {
  locale: Locale;
  bookId: string;
  dict: Dictionary;
}

const STATUSES: BookStatus[] = ["want_to_buy", "want_to_read", "done"];

function formatDescriptionParagraphs(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.includes("\n")) {
    return trimmed
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
  }
  if (trimmed.length <= 420) return [trimmed];
  const sentences = trimmed.split(/(?<=[.!?])\s+/);
  if (sentences.length <= 3) return [trimmed];
  const paragraphs: string[] = [];
  for (let i = 0; i < sentences.length; i += 3) {
    paragraphs.push(sentences.slice(i, i + 3).join(" "));
  }
  return paragraphs;
}

export function BookDetailClient({
  locale,
  bookId,
  dict,
}: BookDetailClientProps) {
  const router = useRouter();
  const { getBook, stores, currency, loading, updateBook, deleteBook } = useBooks();
  const book = getBook(bookId);

  const [status, setStatus] = useState<BookStatus>("want_to_buy");
  const [language, setLanguage] = useState<BookLanguage>("");
  const [note, setNote] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState("");
  const [priceText, setPriceText] = useState("");
  const [store, setStore] = useState("");
  const [priceDate, setPriceDate] = useState("");
  const [boughtDate, setBoughtDate] = useState("");
  const [startReadDate, setStartReadDate] = useState("");
  const [readDate, setReadDate] = useState("");

  const [editingInfo, setEditingInfo] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");

  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (!book) return;
    setStatus(book.status);
    setLanguage(book.language ?? "");
    setNote(book.note);
    setRating(book.rating ?? null);
    setReview(book.review ?? "");
    setPriceText(book.priceIdr !== null ? String(book.priceIdr) : "");
    setStore(book.store);
    setPriceDate(book.priceDate);
    setBoughtDate(book.boughtDate ?? "");
    setStartReadDate(book.startReadDate ?? "");
    setReadDate(book.readDate ?? "");
    setTitle(book.title);
    setAuthor(book.author);
    setCoverUrl(book.coverUrl);
    setDescription(book.description);
  }, [book]);

  function showSaved() {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  }

  async function handleStatusChange(nextStatus: BookStatus) {
    setStatus(nextStatus);
    if (!book) return;
    const today = getTodayDateString();
    const patch: {
      status: BookStatus;
      boughtDate?: string;
      readDate?: string;
    } = { status: nextStatus };

    if (nextStatus === "want_to_read" && !boughtDate) {
      setBoughtDate(today);
      patch.boughtDate = today;
    } else if (nextStatus === "done" && !readDate) {
      setReadDate(today);
      patch.readDate = today;
    }
    await updateBook(book.id, patch);
    showSaved();
  }

  async function handleLanguageChange(lang: "id" | "en") {
    const next: BookLanguage = language === lang ? "" : lang;
    setLanguage(next);
    if (!book) return;
    await updateBook(book.id, { language: next });
    showSaved();
  }

  async function handleRatingChange(stars: number) {
    const next = rating === stars ? null : stars;
    setRating(next);
    if (!book) return;
    await updateBook(book.id, { rating: next });
    showSaved();
  }

  function handlePriceChange(val: string) {
    setPriceText(val);
    if (val.trim() && !priceDate) {
      setPriceDate(getTodayDateString());
    }
  }

  async function handleSaveChanges(e: React.FormEvent) {
    e.preventDefault();
    if (!book) return;

    const numericPrice = priceText.trim()
      ? Number(priceText.replace(/[^\d]/g, ""))
      : null;
    const validPrice =
      numericPrice !== null && Number.isFinite(numericPrice) && numericPrice >= 0
        ? numericPrice
        : null;

    await updateBook(book.id, {
      title: title.trim() || book.title,
      author: author.trim(),
      coverUrl: coverUrl.trim(),
      description: description.trim(),
      status,
      language,
      note: note.trim(),
      rating,
      review: review.trim(),
      priceIdr: validPrice,
      store: store.trim(),
      priceDate: validPrice !== null ? priceDate || getTodayDateString() : priceDate,
      boughtDate,
      startReadDate,
      readDate,
    });

    setEditingInfo(false);
    router.push(`/${locale}/books`);
  }

  async function handleDelete() {
    if (!book) return;
    const confirmed = window.confirm(
      formatTemplate(dict.detail.confirmDelete, { title: book.title })
    );
    if (!confirmed) return;
    await deleteBook(book.id);
    router.push(`/${locale}/books`);
  }

  if (loading) {
    return (
      <div className="min-h-screen max-w-md mx-auto px-5 py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {dict.books.syncing}
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-screen max-w-md mx-auto px-5 py-8 flex flex-col items-center gap-4 text-center">
        <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {dict.detail.notFound}
        </p>
        <Link
          href={`/${locale}/books`}
          className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold"
        >
          {dict.detail.backToList}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto px-5 py-4 gap-5 pb-12">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <Link
          href={`/${locale}/books`}
          aria-label={dict.nav.back}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>

        <div className="flex items-center gap-2">
          {savedToast && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-medium">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {dict.detail.savedToast}
            </span>
          )}

          <button
            type="button"
            onClick={() => setEditingInfo((v) => !v)}
            aria-label={dict.detail.editDetails}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleDelete}
            aria-label={dict.detail.deleteBook}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Book Header Info */}
      <section className="flex gap-4 items-start">
        <BookCover
          src={book.coverUrl}
          alt={book.title}
          className="w-24 h-36"
        />
        <div className="min-w-0 flex-1 flex flex-col gap-1.5">
          <h1 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
            {book.title}
          </h1>
          {book.author && (
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {book.author}
            </p>
          )}
          {book.priceIdr !== null && (
            <p className="font-mono text-sm font-medium text-light-primary dark:text-dark-primary tabular-nums pt-1">
              {formatPrice(book.priceIdr, currency)}
              {book.store ? ` · ${book.store}` : ""}
            </p>
          )}
        </div>
      </section>

      {/* Status & Language Tag Selectors */}
      <section className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {STATUSES.map((s) => {
            const selected = status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => handleStatusChange(s)}
                className={`rounded-full transition-opacity ${
                  selected ? "opacity-100" : "opacity-70 hover:opacity-100"
                }`}
              >
                <StatusTag
                  status={s}
                  label={dict.books.tabs[s]}
                  size="md"
                  selected={selected}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {dict.add.fields.language}:
          </span>
          {(["id", "en"] as const).map((lang) => {
            const selected = language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => handleLanguageChange(lang)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  selected
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                    : "bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant"
                }`}
              >
                {lang === "id" ? dict.add.fields.langId : dict.add.fields.langEn}
              </button>
            );
          })}
        </div>
      </section>

      {/* Description */}
      <section className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
        {(() => {
          const paragraphs = formatDescriptionParagraphs(book.description || "");
          if (paragraphs.length === 0) {
            return (
              <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {dict.detail.noDescription}
              </p>
            );
          }
          const isLong = (book.description || "").length > 480;
          const visibleParagraphs =
            isLong && !descExpanded ? paragraphs.slice(0, 1) : paragraphs;
          return (
            <div className="space-y-3">
              {visibleParagraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="text-sm leading-[1.7] text-light-on-surface dark:text-dark-on-surface break-words [overflow-wrap:anywhere]"
                >
                  {para}
                </p>
              ))}
              {isLong && (
                <button
                  type="button"
                  onClick={() => setDescExpanded((v) => !v)}
                  className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
                >
                  {descExpanded
                    ? locale === "id"
                      ? "Tampilkan lebih sedikit"
                      : "Show less"
                    : locale === "id"
                      ? "Baca selengkapnya"
                      : "Read more"}
                </button>
              )}
            </div>
          );
        })()}
      </section>

      {/* Store Search Buttons */}
      <section className="flex flex-col gap-2.5">
        {stores.map((storeItem, index) => {
          const url = buildStoreSearchUrl(storeItem.searchUrlTemplate, book.title);
          const isPrimary = index === 0;
          const label = formatTemplate(dict.detail.checkOnStore, {
            store: storeItem.name,
          });
          return (
            <a
              key={storeItem.id}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={
                isPrimary
                  ? "w-full min-h-[50px] px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-base flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
                  : "w-full min-h-[50px] px-5 py-3 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-semibold text-base flex items-center justify-center gap-2 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
              }
            >
              <span>{label}</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          );
        })}
      </section>

      {/* Price, Store, Date, Note & Optional Info Edit Form */}
      <form onSubmit={handleSaveChanges} className="flex flex-col gap-4">
        {editingInfo && (
          <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {dict.add.fields.title}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {dict.add.fields.author}
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {dict.add.fields.coverUrl}
              </label>
              <input
                type="url"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {dict.add.fields.description}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
              />
            </div>
          </div>
        )}

        {status === "done" && (
          <div className="p-4 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {dict.detail.reviewSection}
              </h2>
              <div
                role="group"
                aria-label={dict.detail.ratingLabel}
                className="flex items-center gap-1"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = rating !== null && star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => handleRatingChange(star)}
                      aria-label={`${star} / 5`}
                      className="p-1 rounded-md transition-transform active:scale-90"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          active
                            ? "fill-[#E63946] text-[#E63946]"
                            : "text-light-outline-variant dark:text-dark-outline-variant"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={3}
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder={dict.detail.reviewPlaceholder}
              className="w-full p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
            />
          </div>
        )}

        {(status === "want_to_read" ||
          status === "done" ||
          boughtDate ||
          startReadDate ||
          readDate) && (
          <div className="p-4 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <h2 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {dict.detail.datesSection}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="detail-bought-date"
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {dict.detail.boughtDate}
                </label>
                <input
                  id="detail-bought-date"
                  type="date"
                  value={boughtDate}
                  onChange={(e) => setBoughtDate(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="detail-start-read-date"
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {dict.detail.startReadDate}
                </label>
                <input
                  id="detail-start-read-date"
                  type="date"
                  value={startReadDate}
                  onChange={(e) => setStartReadDate(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs"
                />
              </div>

              {(status === "done" || readDate) && (
                <div className="col-span-2 flex flex-col gap-1.5">
                  <label
                    htmlFor="detail-read-date"
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {dict.detail.readDate}
                  </label>
                  <input
                    id="detail-read-date"
                    type="date"
                    value={readDate}
                    onChange={(e) => setReadDate(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h2 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            {dict.detail.priceSection}
          </h2>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="detail-price"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {locale === "id" ? `Harga (${currency})` : `Price (${currency})`}
            </label>
            <input
              id="detail-price"
              type="number"
              inputMode="numeric"
              min={0}
              value={priceText}
              onChange={(e) => handlePriceChange(e.target.value)}
              placeholder={dict.detail.pricePlaceholder}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="detail-store"
                className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {dict.add.fields.store}
              </label>
              <input
                id="detail-store"
                type="text"
                value={store}
                onChange={(e) => setStore(e.target.value)}
                placeholder={dict.detail.storePlaceholder}
                className="w-full min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="detail-date"
                className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {dict.add.fields.priceDate}
              </label>
              <input
                id="detail-date"
                type="date"
                value={priceDate}
                onChange={(e) => setPriceDate(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {stores.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setStore(s.name);
                  if (!priceDate) setPriceDate(getTodayDateString());
                }}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
              >
                {s.name}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <label
              htmlFor="detail-note"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {dict.add.fields.note}
            </label>
            <textarea
              id="detail-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={dict.add.fields.notePlaceholder}
              className="w-full p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] mt-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
          >
            {savedToast ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{dict.detail.savedToast}</span>
              </>
            ) : (
              <span>{dict.detail.savePrice}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
