export type BookStatus = "want_to_buy" | "want_to_read" | "done";
export type BookLanguage = "id" | "en" | "";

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
  priceIdr: number | null;
  store: string;
  priceDate: string; // YYYY-MM-DD or ""
  boughtDate?: string; // YYYY-MM-DD or ""
  startReadDate?: string; // YYYY-MM-DD or ""
  readDate?: string; // YYYY-MM-DD or ""
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type BookInput = Omit<Book, "id" | "createdAt" | "updatedAt">;

export interface OpenLibrarySearchItem {
  key: string; // e.g. "/works/OL12345W"
  title: string;
  author: string;
  coverUrl: string;
  isbn: string;
  firstPublishYear?: number;
}

export interface BooksBackupJson {
  version: 1;
  exportedAt: string;
  books: Book[];
}
