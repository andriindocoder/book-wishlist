import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import type { OnlineStore } from "@/types/store";

const STORES_CACHE_KEY = "pustaka_stores_v1";
const CURRENCY_KEY = "pustaka_currency_v1";

export type CurrencyCode = "IDR" | "USD" | "SGD" | "MYR" | "EUR" | "GBP" | "JPY";

export const CURRENCIES: { code: CurrencyCode; symbol: string; locale: string }[] = [
  { code: "IDR", symbol: "Rp", locale: "id-ID" },
  { code: "USD", symbol: "$", locale: "en-US" },
  { code: "SGD", symbol: "S$", locale: "en-SG" },
  { code: "MYR", symbol: "RM", locale: "ms-MY" },
  { code: "EUR", symbol: "€", locale: "en-IE" },
  { code: "GBP", symbol: "£", locale: "en-GB" },
  { code: "JPY", symbol: "¥", locale: "ja-JP" },
];

export function loadLocalCurrency(): CurrencyCode {
  if (typeof window === "undefined") return "IDR";
  try {
    const val = window.localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
    return CURRENCIES.some((c) => c.code === val) ? (val as CurrencyCode) : "IDR";
  } catch {
    return "IDR";
  }
}

export function saveLocalCurrency(code: CurrencyCode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CURRENCY_KEY, code);
  } catch {
    // Ignore
  }
}

export function formatPrice(amount: number | null, currency: CurrencyCode = "IDR"): string {
  if (amount === null || Number.isNaN(amount) || amount < 0) return "";
  const cfg = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0];
  const formatted = new Intl.NumberFormat(cfg.locale).format(Math.round(amount));
  return `${cfg.symbol} ${formatted}`;
}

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

export function getGramediaSearchUrl(title: string): string {
  return buildStoreSearchUrl(DEFAULT_ONLINE_STORES[0].searchUrlTemplate, title);
}

export function getTokopediaSearchUrl(title: string): string {
  return buildStoreSearchUrl(DEFAULT_ONLINE_STORES[1].searchUrlTemplate, title);
}

export function formatIdr(amount: number | null): string {
  if (amount === null || Number.isNaN(amount) || amount < 0) return "";
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(amount))}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function loadLocalStores(): OnlineStore[] {
  if (typeof window === "undefined") return DEFAULT_ONLINE_STORES;
  try {
    const raw = window.localStorage.getItem(STORES_CACHE_KEY);
    if (!raw) return DEFAULT_ONLINE_STORES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ONLINE_STORES;
    return parsed
      .filter(
        (s): s is OnlineStore =>
          Boolean(s && typeof s.id === "string" && typeof s.name === "string" && typeof s.searchUrlTemplate === "string")
      )
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch {
    return DEFAULT_ONLINE_STORES;
  }
}

export function saveLocalStores(stores: OnlineStore[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORES_CACHE_KEY, JSON.stringify(stores));
  } catch {
    // Ignore quota errors
  }
}

export async function fetchFirestoreStores(db: Firestore): Promise<OnlineStore[]> {
  const colRef = collection(db, "stores");
  const q = query(colRef, orderBy("order", "asc"));
  const snap = await getDocs(q);
  const items: OnlineStore[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    if (typeof d.name === "string" && typeof d.searchUrlTemplate === "string") {
      items.push({
        id: docSnap.id,
        name: d.name,
        searchUrlTemplate: d.searchUrlTemplate,
        order: typeof d.order === "number" ? d.order : 0,
        updatedAt: typeof d.updatedAt === "string" ? d.updatedAt : "",
      });
    }
  });
  return items;
}

export async function upsertFirestoreStore(
  db: Firestore,
  store: OnlineStore
): Promise<void> {
  const docRef = doc(db, "stores", store.id);
  await setDoc(
    docRef,
    {
      name: store.name.trim().slice(0, 60),
      searchUrlTemplate: store.searchUrlTemplate.trim().slice(0, 500),
      order: Math.max(0, Math.min(1000, Math.round(store.order))),
      updatedAt: store.updatedAt,
    },
    { merge: true }
  );
}

export async function deleteFirestoreStore(
  db: Firestore,
  storeId: string
): Promise<void> {
  const docRef = doc(db, "stores", storeId);
  await deleteDoc(docRef);
}
