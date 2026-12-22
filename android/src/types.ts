export type BookStatus = "want_to_buy" | "want_to_read" | "done";
export type BookLanguage = "" | "id" | "en";
export type AppLocale = "en" | "id";
export type CurrencyCode = "IDR" | "USD" | "SGD" | "MYR" | "EUR" | "GBP" | "JPY";

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  coverUrl: string;
  isbn?: string;
  openLibraryKey?: string;
  language?: BookLanguage;
  status: BookStatus;
  note: string;
  rating?: number | null;
  review?: string;
  boughtDate?: string;
  startReadDate?: string;
  readDate?: string;
  priceIdr: number | null;
  store: string;
  priceDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface OpenLibrarySearchItem {
  key: string;
  title: string;
  author: string;
  coverUrl: string;
  isbn: string;
  firstPublishYear?: number;
}

export interface OnlineStore {
  id: string;
  name: string;
  searchUrlTemplate: string;
  order: number;
  updatedAt: string;
}
