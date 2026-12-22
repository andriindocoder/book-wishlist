"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  buildBackupJson,
  clearGuestBooks,
  createBookObject,
  deleteFirestoreBook,
  fetchFirestoreBooks,
  loadLocalBooks,
  parseBackupJson,
  saveLocalBooks,
  upsertFirestoreBook,
} from "@/lib/books-storage";
import {
  getFirebaseClient,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutUser,
} from "@/lib/firebase";
import type { Book, BookInput } from "@/types/book";

interface BooksContextValue {
  books: Book[];
  loading: boolean;
  syncing: boolean;
  isOffline: boolean;
  user: User | null;
  firebaseReady: boolean;
  addBook: (input: BookInput) => Promise<Book>;
  updateBook: (id: string, patch: Partial<BookInput>) => Promise<Book | null>;
  deleteBook: (id: string) => Promise<void>;
  getBook: (id: string) => Book | undefined;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  exportJson: () => void;
  importJson: (fileText: string) => Promise<number>;
}

const BooksContext = createContext<BooksContextValue | null>(null);

function sortByUpdatedDesc(items: Book[]): Book[] {
  return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function BooksProvider({ children }: { children: ReactNode }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const client = getFirebaseClient();
    if (!client) {
      setBooks(sortByUpdatedDesc(loadLocalBooks(null)));
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(client.auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setBooks(sortByUpdatedDesc(loadLocalBooks(null)));
        setLoading(false);
        return;
      }

      // Immediately show cached books for this user so offline works instantaneously
      const cachedUserBooks = loadLocalBooks(nextUser.uid);
      if (cachedUserBooks.length > 0) {
        setBooks(sortByUpdatedDesc(cachedUserBooks));
      }
      setLoading(false);
      setSyncing(true);

      try {
        const guestBooks = loadLocalBooks(null);
        const remoteBooks = await fetchFirestoreBooks(client.db, nextUser.uid);

        const mergedMap = new Map<string, Book>();
        for (const b of remoteBooks) mergedMap.set(b.id, b);

        // Merge any guest-mode books into Firestore on sign-in
        if (guestBooks.length > 0) {
          for (const gb of guestBooks) {
            if (!mergedMap.has(gb.id)) {
              mergedMap.set(gb.id, gb);
              await upsertFirestoreBook(client.db, nextUser.uid, gb);
            }
          }
          clearGuestBooks();
        }

        const merged = sortByUpdatedDesc(Array.from(mergedMap.values()));
        setBooks(merged);
        saveLocalBooks(merged, nextUser.uid);
      } catch {
        // Offline or network error: keep cached user books
      } finally {
        setSyncing(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const addBook = useCallback(
    async (input: BookInput): Promise<Book> => {
      const book = createBookObject(input);
      setBooks((prev) => {
        const next = sortByUpdatedDesc([book, ...prev]);
        saveLocalBooks(next, user?.uid ?? null);
        return next;
      });

      const client = getFirebaseClient();
      if (client && user) {
        try {
          await upsertFirestoreBook(client.db, user.uid, book);
        } catch {
          // Local cache already updated; Firestore persistence will sync when online
        }
      }
      return book;
    },
    [user]
  );

  const updateBook = useCallback(
    async (id: string, patch: Partial<BookInput>): Promise<Book | null> => {
      const existing = books.find((b) => b.id === id);
      if (!existing) return null;

      const updatedBook: Book = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      };

      setBooks((prev) => {
        const next = prev.map((b) => (b.id === id ? updatedBook : b));
        const sorted = sortByUpdatedDesc(next);
        saveLocalBooks(sorted, user?.uid ?? null);
        return sorted;
      });

      const client = getFirebaseClient();
      if (client && user) {
        try {
          await upsertFirestoreBook(client.db, user.uid, updatedBook);
        } catch {
          // Offline persistence handles sync
        }
      }
      return updatedBook;
    },
    [books, user]
  );

  const deleteBook = useCallback(
    async (id: string): Promise<void> => {
      setBooks((prev) => {
        const next = prev.filter((b) => b.id !== id);
        saveLocalBooks(next, user?.uid ?? null);
        return next;
      });

      const client = getFirebaseClient();
      if (client && user) {
        try {
          await deleteFirestoreBook(client.db, user.uid, id);
        } catch {
          // Offline persistence handles sync
        }
      }
    },
    [user]
  );

  const getBook = useCallback(
    (id: string) => books.find((b) => b.id === id),
    [books]
  );

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const exportJson = useCallback(() => {
    const json = buildBackupJson(books);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const datePart = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `pustaka-books-${datePart}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [books]);

  const importJson = useCallback(
    async (fileText: string): Promise<number> => {
      const imported = parseBackupJson(fileText);
      if (!imported) {
        throw new Error("INVALID_JSON");
      }

      const client = getFirebaseClient();
      let addedOrUpdated = 0;

      setBooks((prev) => {
        const map = new Map<string, Book>();
        for (const b of prev) map.set(b.id, b);
        for (const b of imported) {
          map.set(b.id, b);
          addedOrUpdated += 1;
        }
        const merged = sortByUpdatedDesc(Array.from(map.values()));
        saveLocalBooks(merged, user?.uid ?? null);
        return merged;
      });

      if (client && user) {
        for (const b of imported) {
          try {
            await upsertFirestoreBook(client.db, user.uid, b);
          } catch {
            // Continue syncing remaining items
          }
        }
      }

      return addedOrUpdated;
    },
    [user]
  );

  return (
    <BooksContext.Provider
      value={{
        books,
        loading,
        syncing,
        isOffline,
        user,
        firebaseReady: isFirebaseConfigured,
        addBook,
        updateBook,
        deleteBook,
        getBook,
        signIn,
        signOut,
        exportJson,
        importJson,
      }}
    >
      {children}
    </BooksContext.Provider>
  );
}

export function useBooks(): BooksContextValue {
  const ctx = useContext(BooksContext);
  if (!ctx) {
    throw new Error("useBooks must be used within BooksProvider");
  }
  return ctx;
}
