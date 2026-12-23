import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Book, BookStatus, CurrencyCode, OnlineStore, OpenLibrarySearchItem } from "./types";

export const CURRENCIES: { code: CurrencyCode; symbol: string }[] = [
  { code: "IDR", symbol: "Rp" },
  { code: "USD", symbol: "$" },
  { code: "SGD", symbol: "S$" },
  { code: "MYR", symbol: "RM" },
  { code: "EUR", symbol: "€" },
  { code: "GBP", symbol: "£" },
  { code: "JPY", symbol: "¥" },
];

const BOOKS_KEY = "pustakahq_books_v1";
const USER_CACHE_PREFIX = "pustakahq_books_uid_";
const STORES_KEY = "pustakahq_stores_v1";
const PREFS_KEY = "pustakahq_prefs_v1";
const USER_AGENT = "PustakaHQ-Mobile/1.0 (https://book-wishlist.appcentrum.com)";

export const DEFAULT_ONLINE_STORES: OnlineStore[] = [
  {
    id: "gramedia",
    name: "Gramedia",
    searchUrlTemplate: "https://www.gramedia.com/search?q={query}",
    order: 1,
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tokopedia",
    name: "Tokopedia",
    searchUrlTemplate: "https://www.tokopedia.com/search?st=product&q={query}",
    order: 2,
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

export function buildStoreSearchUrl(template: string, title: string): string {
  const encoded = encodeURIComponent(title.trim());
  if (template.includes("{query}")) {
    return template.replace(/\{query\}/g, encoded);
  }
  const sep = template.includes("?") ? "&" : "?";
  return `${template}${sep}q=${encoded}`;
}

export async function loadLocalStores(): Promise<OnlineStore[]> {
  try {
    const raw = await AsyncStorage.getItem(STORES_KEY);
    if (!raw) return DEFAULT_ONLINE_STORES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ONLINE_STORES;
    return (parsed as OnlineStore[]).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch {
    return DEFAULT_ONLINE_STORES;
  }
}

export async function saveLocalStores(stores: OnlineStore[]): Promise<void> {
  await AsyncStorage.setItem(STORES_KEY, JSON.stringify(stores));
}

function getStorageKey(uid?: string | null): string {
  return uid ? `${USER_CACHE_PREFIX}${uid}` : BOOKS_KEY;
}

export async function loadBooks(uid?: string | null): Promise<Book[]> {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Book[]).sort((a, b) =>
      (b.updatedAt || "").localeCompare(a.updatedAt || "")
    );
  } catch {
    return [];
  }
}

export async function saveBooks(books: Book[], uid?: string | null): Promise<void> {
  const sorted = [...books].sort((a, b) =>
    (b.updatedAt || "").localeCompare(a.updatedAt || "")
  );
  await AsyncStorage.setItem(getStorageKey(uid), JSON.stringify(sorted));
}

export async function clearGuestBooks(): Promise<void> {
  await AsyncStorage.removeItem(BOOKS_KEY);
}

export async function loadPrefs(): Promise<{ dark: boolean; lang: "en" | "id"; currency: CurrencyCode }> {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (!raw) return { dark: false, lang: "en", currency: "IDR" };
    const obj = JSON.parse(raw);
    const cur = CURRENCIES.some((c) => c.code === obj.currency) ? (obj.currency as CurrencyCode) : "IDR";
    return {
      dark: Boolean(obj.dark),
      lang: obj.lang === "id" ? "id" : "en",
      currency: cur,
    };
  } catch {
    return { dark: false, lang: "en", currency: "IDR" };
  }
}

export async function savePrefs(prefs: { dark: boolean; lang: "en" | "id"; currency: CurrencyCode }) {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatIdr(amount: number | null, currency: CurrencyCode = "IDR"): string {
  if (amount === null || Number.isNaN(amount) || amount < 0) return "";
  const cfg = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0];
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, currency === "IDR" || currency === "EUR" ? "." : ",");
  return `${cfg.symbol} ${formatted}`;
}

export function getGramediaUrl(title: string): string {
  return `https://www.gramedia.com/search?q=${encodeURIComponent(title.trim())}`;
}

export function getTokopediaUrl(title: string): string {
  return `https://www.tokopedia.com/search?st=product&q=${encodeURIComponent(title.trim())}`;
}

export function nextStatus(current: BookStatus): BookStatus {
  if (current === "want_to_buy") return "want_to_read";
  if (current === "want_to_read") return "done";
  return "want_to_buy";
}

export function statusLabel(status: BookStatus, lang: "en" | "id"): string {
  if (status === "want_to_buy") return lang === "id" ? "Ingin Dibeli" : "Want to Buy";
  if (status === "want_to_read") return lang === "id" ? "Sudah Dibeli" : "Bought · To Read";
  return lang === "id" ? "Sudah Dibaca" : "Read";
}

export async function searchOpenLibrary(query: string): Promise<OpenLibrarySearchItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const cleanIsbn = trimmed.replace(/[-\s]/g, "");
  const isIsbn = /^(97[89])?\d{9}[\dXx]$/.test(cleanIsbn);
  const param = isIsbn
    ? `isbn=${encodeURIComponent(cleanIsbn)}`
    : `q=${encodeURIComponent(trimmed)}`;

  const res = await fetch(
    `https://openlibrary.org/search.json?${param}&fields=key,title,author_name,cover_i,isbn,first_publish_year&limit=8`,
    { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } }
  );
  if (!res.ok) return [];
  const data = await res.json();
  const docs = Array.isArray(data.docs) ? data.docs : [];
  return docs
    .filter((d: Record<string, unknown>) => typeof d.key === "string" && typeof d.title === "string")
    .map((d: Record<string, unknown>) => ({
      key: d.key as string,
      title: (d.title as string).trim(),
      author: Array.isArray(d.author_name) ? d.author_name.join(", ") : "",
      coverUrl:
        typeof d.cover_i === "number"
          ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
          : "",
      isbn: Array.isArray(d.isbn) && d.isbn.length > 0 ? String(d.isbn[0]) : "",
      firstPublishYear:
        typeof d.first_publish_year === "number" ? d.first_publish_year : undefined,
    }));
}

export async function fetchOpenLibraryDetails(
  key: string
): Promise<{ description: string; coverUrl: string }> {
  if (!/^\/(works|books)\/OL[A-Za-z0-9]+$/.test(key)) {
    return { description: "", coverUrl: "" };
  }
  const res = await fetch(`https://openlibrary.org${key}.json`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!res.ok) return { description: "", coverUrl: "" };
  const data = await res.json();
  let description = "";
  if (typeof data.description === "string") {
    description = data.description.trim();
  } else if (data.description && typeof data.description.value === "string") {
    description = data.description.value.trim();
  }
  const coverId =
    Array.isArray(data.covers) && data.covers.length > 0 && data.covers[0] > 0
      ? data.covers[0]
      : null;
  return {
    description,
    coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : "",
  };
}

export function extractGramediaSlug(rawUrl: string): string | null {
  const match = rawUrl.trim().match(/^https?:\/\/(?:www\.)?gramedia\.com\/products\/([A-Za-z0-9_-]+)\/?(?:\?.*)?$/i);
  return match ? match[1] : null;
}

export async function fetchGramediaProduct(rawUrl: string): Promise<{
  title: string;
  author: string;
  coverUrl: string;
  description: string;
  priceIdr: number | null;
  store: string;
  isbn: string;
  language: "" | "id" | "en";
} | null> {
  const slug = extractGramediaSlug(rawUrl);
  if (!slug) return null;
  const headers = {
    Origin: "https://www.gramedia.com",
    Referer: "https://www.gramedia.com/",
    Accept: "application/json",
  };
  const [metaRes, varRes] = await Promise.all([
    fetch(`https://api-service.gramedia.com/api/v2/public/product-detail-meta/${encodeURIComponent(slug)}`, { headers }),
    fetch(`https://api-service.gramedia.com/api/v2/public/product-detail-variants/${encodeURIComponent(slug)}`, { headers }),
  ]);
  const metaJson = metaRes.ok ? await metaRes.json() : null;
  const varJson = varRes.ok ? await varRes.json() : null;
  const meta = metaJson?.data;
  const v = Array.isArray(varJson?.data) && varJson.data.length > 0 ? varJson.data[0] : null;
  if (!meta && !v) return null;

  const title = (typeof meta?.title === "string" && meta.title.trim()) || (typeof v?.title === "string" && v.title.trim()) || "";
  const author = typeof meta?.author === "string" ? meta.author.trim() : "";
  const description = typeof meta?.description === "string" ? meta.description.replace(/\r\n/g, "\n").trim() : "";
  const coverUrl = Array.isArray(meta?.image) && meta.image[0]?.image ? String(meta.image[0].image).trim() : "";
  const rawPrice = v?.final_price ?? v?.slice_price;
  const priceIdr = typeof rawPrice === "number" && rawPrice > 0 ? Math.round(rawPrice) : null;

  let isbn = typeof meta?.isbn === "string" ? meta.isbn.trim() : "";
  let language: "" | "id" | "en" = "";
  const specs = Array.isArray(v?.specifications) ? v.specifications : [];
  for (const s of specs) {
    const label = typeof s?.label === "string" ? s.label.toLowerCase() : "";
    const val = typeof s?.value === "string" ? s.value.trim() : "";
    if (!isbn && label === "isbn" && val) isbn = val;
    if (!language && (label === "bahasa" || label === "language") && val) {
      if (val.toLowerCase().includes("indonesia")) language = "id";
      else if (val.toLowerCase().includes("english") || val.toLowerCase().includes("inggris")) language = "en";
    }
  }
  return { title, author, coverUrl, description, priceIdr, store: "Gramedia", isbn, language };
}
