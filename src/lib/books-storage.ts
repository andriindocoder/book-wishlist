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
import type {
  Book,
  BookInput,
  BookLanguage,
  BookStatus,
  BooksBackupJson,
} from "@/types/book";

const GUEST_STORAGE_KEY = "pustaka_books_v1";
const USER_CACHE_PREFIX = "pustaka_books_uid_";

function getCacheKey(uid: string | null): string {
  return uid ? `${USER_CACHE_PREFIX}${uid}` : GUEST_STORAGE_KEY;
}

export function loadLocalBooks(uid: string | null = null): Book[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getCacheKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeBook).filter((b): b is Book => b !== null);
  } catch {
    return [];
  }
}

export function saveLocalBooks(books: Book[], uid: string | null = null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getCacheKey(uid), JSON.stringify(books));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGuestBooks(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

const VALID_STATUSES: BookStatus[] = ["want_to_buy", "want_to_read", "done"];
const VALID_LANGUAGES: BookLanguage[] = ["id", "en", ""];

export function sanitizeBook(raw: unknown): Book | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  if (!title) return null;

  const now = new Date().toISOString();
  const status = VALID_STATUSES.includes(obj.status as BookStatus)
    ? (obj.status as BookStatus)
    : "want_to_buy";

  const priceRaw = obj.priceIdr;
  let priceIdr: number | null = null;
  if (typeof priceRaw === "number" && Number.isFinite(priceRaw) && priceRaw >= 0) {
    priceIdr = Math.round(priceRaw);
  }

  const ratingRaw = obj.rating;
  let rating: number | null = null;
  if (
    typeof ratingRaw === "number" &&
    Number.isInteger(ratingRaw) &&
    ratingRaw >= 1 &&
    ratingRaw <= 5
  ) {
    rating = ratingRaw;
  }

  return {
    id:
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : generateBookId(),
    title: title.slice(0, 300),
    author: typeof obj.author === "string" ? obj.author.trim().slice(0, 200) : "",
    description:
      typeof obj.description === "string"
        ? obj.description.trim().slice(0, 5000)
        : "",
    coverUrl:
      typeof obj.coverUrl === "string" ? obj.coverUrl.trim().slice(0, 1000) : "",
    isbn: typeof obj.isbn === "string" ? obj.isbn.trim().slice(0, 32) : "",
    openLibraryKey:
      typeof obj.openLibraryKey === "string"
        ? obj.openLibraryKey.trim().slice(0, 128)
        : "",
    language: VALID_LANGUAGES.includes(obj.language as BookLanguage)
      ? (obj.language as BookLanguage)
      : "",
    status,
    note: typeof obj.note === "string" ? obj.note.trim().slice(0, 2000) : "",
    rating,
    review:
      typeof obj.review === "string" ? obj.review.trim().slice(0, 5000) : "",
    priceIdr,
    store: typeof obj.store === "string" ? obj.store.trim().slice(0, 100) : "",
    priceDate:
      typeof obj.priceDate === "string" ? obj.priceDate.trim().slice(0, 32) : "",
    boughtDate:
      typeof obj.boughtDate === "string"
        ? obj.boughtDate.trim().slice(0, 32)
        : "",
    startReadDate:
      typeof obj.startReadDate === "string"
        ? obj.startReadDate.trim().slice(0, 32)
        : "",
    readDate:
      typeof obj.readDate === "string" ? obj.readDate.trim().slice(0, 32) : "",
    createdAt:
      typeof obj.createdAt === "string" && obj.createdAt ? obj.createdAt : now,
    updatedAt:
      typeof obj.updatedAt === "string" && obj.updatedAt ? obj.updatedAt : now,
  };
}

export function generateBookId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `book_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createBookObject(input: BookInput): Book {
  const now = new Date().toISOString();
  return {
    id: generateBookId(),
    title: input.title.trim().slice(0, 300),
    author: input.author.trim().slice(0, 200),
    description: input.description.trim().slice(0, 5000),
    coverUrl: input.coverUrl.trim().slice(0, 1000),
    isbn: (input.isbn ?? "").trim().slice(0, 32),
    openLibraryKey: (input.openLibraryKey ?? "").trim().slice(0, 128),
    language: input.language ?? "",
    status: input.status,
    note: input.note.trim().slice(0, 2000),
    rating:
      typeof input.rating === "number" &&
      input.rating >= 1 &&
      input.rating <= 5
        ? Math.round(input.rating)
        : null,
    review: (input.review ?? "").trim().slice(0, 5000),
    priceIdr: input.priceIdr,
    store: input.store.trim().slice(0, 100),
    priceDate: input.priceDate.trim().slice(0, 32),
    boughtDate: (input.boughtDate ?? "").trim().slice(0, 32),
    startReadDate: (input.startReadDate ?? "").trim().slice(0, 32),
    readDate: (input.readDate ?? "").trim().slice(0, 32),
    createdAt: now,
    updatedAt: now,
  };
}

export function toFirestorePayload(book: Book) {
  return {
    title: book.title,
    author: book.author,
    description: book.description,
    coverUrl: book.coverUrl,
    isbn: book.isbn ?? "",
    openLibraryKey: book.openLibraryKey ?? "",
    language: book.language ?? "",
    status: book.status,
    note: book.note,
    rating: book.rating ?? null,
    review: book.review ?? "",
    priceIdr: book.priceIdr,
    store: book.store,
    priceDate: book.priceDate,
    boughtDate: book.boughtDate ?? "",
    startReadDate: book.startReadDate ?? "",
    readDate: book.readDate ?? "",
    createdAt: book.createdAt,
    updatedAt: book.updatedAt,
  };
}

export async function fetchFirestoreBooks(
  db: Firestore,
  uid: string
): Promise<Book[]> {
  const colRef = collection(db, "users", uid, "books");
  const q = query(colRef, orderBy("updatedAt", "desc"));
  const snap = await getDocs(q);
  const items: Book[] = [];
  snap.forEach((docSnap) => {
    const book = sanitizeBook({ id: docSnap.id, ...docSnap.data() });
    if (book) items.push(book);
  });
  return items;
}

export async function upsertFirestoreBook(
  db: Firestore,
  uid: string,
  book: Book
): Promise<void> {
  const docRef = doc(db, "users", uid, "books", book.id);
  await setDoc(docRef, toFirestorePayload(book), { merge: true });
}

export async function deleteFirestoreBook(
  db: Firestore,
  uid: string,
  bookId: string
): Promise<void> {
  const docRef = doc(db, "users", uid, "books", bookId);
  await deleteDoc(docRef);
}

export function buildBackupJson(books: Book[]): string {
  const payload: BooksBackupJson = {
    version: 1,
    exportedAt: new Date().toISOString(),
    books,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(rawText: string): Book[] | null {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    let list: unknown[] | null = null;
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (
      parsed &&
      typeof parsed === "object" &&
      "books" in parsed &&
      Array.isArray((parsed as { books: unknown }).books)
    ) {
      list = (parsed as { books: unknown[] }).books;
    }
    if (!list) return null;
    const sanitized = list
      .map(sanitizeBook)
      .filter((b): b is Book => b !== null);
    return sanitized;
  } catch {
    return null;
  }
}
