import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  auth,
  deleteFirestoreBook,
  fetchFirestoreBooks,
  fetchFirestoreStores,
  loginWithGoogle,
  onAuthStateChanged,
  signOutUser,
  upsertFirestoreBook,
  type User,
} from "./src/firebase";
import {
  clearGuestBooks,
  DEFAULT_ONLINE_STORES,
  loadBooks,
  loadLocalStores,
  loadPrefs,
  nextStatus,
  saveBooks,
  saveLocalStores,
  savePrefs,
  todayDateString,
} from "./src/storage";
import { DarkTheme, LightTheme, Palette } from "./src/theme";
import type { AppLocale, Book, CurrencyCode, OnlineStore } from "./src/types";
import { MyBooksScreen } from "./src/screens/MyBooksScreen";
import { AddBookScreen } from "./src/screens/AddBookScreen";
import { BookDetailScreen } from "./src/screens/BookDetailScreen";

type Screen =
  | { name: "books" }
  | { name: "add" }
  | { name: "detail"; id: string };

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [stores, setStores] = useState<OnlineStore[]>(DEFAULT_ONLINE_STORES);
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [dark, setDark] = useState(false);
  const [lang, setLang] = useState<AppLocale>("en");
  const [currency, setCurrency] = useState<CurrencyCode>("IDR");
  const [screen, setScreen] = useState<Screen>({ name: "books" });
  const [showSplash, setShowSplash] = useState(true);
  const splashOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let mounted = true;
    loadPrefs().then((prefs) => {
      if (!mounted) return;
      setDark(prefs.dark);
      setLang(prefs.lang);
      setCurrency(prefs.currency);
    });
    loadLocalStores().then((localStores) => {
      if (mounted) setStores(localStores);
    });
    fetchFirestoreStores()
      .then((remoteStores) => {
        if (mounted && remoteStores.length > 0) {
          setStores(remoteStores);
          saveLocalStores(remoteStores);
        }
      })
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!mounted) return;
      setUser(nextUser);

      if (!nextUser) {
        const guest = await loadBooks(null);
        if (mounted) setBooks(guest);
      } else {
        const cached = await loadBooks(nextUser.uid);
        if (mounted && cached.length > 0) setBooks(cached);
        setSyncing(true);
        try {
          const guestBooks = await loadBooks(null);
          const remoteBooks = await fetchFirestoreBooks(nextUser.uid);
          const map = new Map<string, Book>();
          remoteBooks.forEach((b) => map.set(b.id, b));
          if (guestBooks.length > 0) {
            for (const gb of guestBooks) {
              if (!map.has(gb.id)) {
                map.set(gb.id, gb);
                await upsertFirestoreBook(nextUser.uid, gb);
              }
            }
            await clearGuestBooks();
          }
          const merged = Array.from(map.values()).sort((a, b) =>
            (b.updatedAt || "").localeCompare(a.updatedAt || "")
          );
          if (mounted) setBooks(merged);
          await saveBooks(merged, nextUser.uid);
        } catch {
          // Offline: keep cached books
        } finally {
          if (mounted) setSyncing(false);
        }
      }

      setTimeout(() => {
        Animated.timing(splashOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          if (mounted) setShowSplash(false);
        });
      }, 650);
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [splashOpacity]);

  const theme = dark ? DarkTheme : LightTheme;

  function handleToggleTheme() {
    const next = !dark;
    setDark(next);
    savePrefs({ dark: next, lang, currency });
  }

  function handleToggleLang() {
    const next: AppLocale = lang === "en" ? "id" : "en";
    setLang(next);
    savePrefs({ dark, lang: next, currency });
  }

  function handleChangeCurrency(next: CurrencyCode) {
    setCurrency(next);
    savePrefs({ dark, lang, currency: next });
  }

  function updateAllBooks(next: Book[]) {
    const sorted = [...next].sort((a, b) =>
      (b.updatedAt || "").localeCompare(a.updatedAt || "")
    );
    setBooks(sorted);
    saveBooks(sorted, user?.uid ?? null);
  }

  function handleCycleStatus(id: string) {
    const today = todayDateString();
    const now = new Date().toISOString();
    let changedBook: Book | null = null;
    const nextList = books.map((b) => {
      if (b.id !== id) return b;
      const st = nextStatus(b.status);
      changedBook = {
        ...b,
        status: st,
        boughtDate: st === "want_to_read" && !b.boughtDate ? today : b.boughtDate,
        readDate: st === "done" && !b.readDate ? today : b.readDate,
        updatedAt: now,
      };
      return changedBook;
    });
    updateAllBooks(nextList);
    if (user && changedBook) {
      upsertFirestoreBook(user.uid, changedBook).catch(() => {});
    }
  }

  const activeBook =
    screen.name === "detail" ? books.find((b) => b.id === screen.id) : undefined;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: showSplash ? Palette.navy : theme.background }}>
        <StatusBar style={showSplash || dark ? "light" : "dark"} />

        {screen.name === "books" && (
          <MyBooksScreen
            books={books}
            user={user}
            syncing={syncing}
            theme={theme}
            dark={dark}
            lang={lang}
            currency={currency}
            onToggleTheme={handleToggleTheme}
            onToggleLang={handleToggleLang}
            onChangeCurrency={handleChangeCurrency}
            onSignIn={async () => {
              await loginWithGoogle();
            }}
            onSignOut={async () => {
              await signOutUser();
            }}
            onCycleStatus={handleCycleStatus}
            onImportBooks={(imported) => {
              const map = new Map<string, Book>();
              books.forEach((b) => map.set(b.id, b));
              imported.forEach((b) => map.set(b.id, b));
              updateAllBooks(Array.from(map.values()));
              if (user) {
                imported.forEach((b) => {
                  upsertFirestoreBook(user.uid, b).catch(() => {});
                });
              }
            }}
            onAddPress={() => setScreen({ name: "add" })}
            onBookPress={(id) => setScreen({ name: "detail", id })}
          />
        )}

        {screen.name === "add" && (
          <AddBookScreen
            theme={theme}
            lang={lang}
            currency={currency}
            onBack={() => setScreen({ name: "books" })}
            onSave={(data) => {
              const now = new Date().toISOString();
              const today = todayDateString();
              const newBook: Book = {
                id: `book_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                title: data.title.trim(),
                author: data.author.trim(),
                description: data.description.trim(),
                coverUrl: data.coverUrl.trim(),
                isbn: data.isbn.trim(),
                openLibraryKey: data.openLibraryKey.trim(),
                language: data.language,
                status: data.status,
                note: data.note.trim(),
                priceIdr: data.priceIdr,
                store: data.store.trim(),
                priceDate: data.priceIdr !== null ? today : "",
                boughtDate:
                  data.status === "want_to_read" || data.status === "done"
                    ? today
                    : "",
                readDate: data.status === "done" ? today : "",
                createdAt: now,
                updatedAt: now,
              };
              updateAllBooks([newBook, ...books]);
              if (user) {
                upsertFirestoreBook(user.uid, newBook).catch(() => {});
              }
              setScreen({ name: "books" });
            }}
          />
        )}

        {screen.name === "detail" && activeBook && (
          <BookDetailScreen
            book={activeBook}
            stores={stores}
            theme={theme}
            lang={lang}
            currency={currency}
            onBack={() => setScreen({ name: "books" })}
            onUpdate={(updated) => {
              const stamped = { ...updated, updatedAt: new Date().toISOString() };
              updateAllBooks(
                books.map((b) => (b.id === stamped.id ? stamped : b))
              );
              if (user) {
                upsertFirestoreBook(user.uid, stamped).catch(() => {});
              }
            }}
            onDelete={(id) => {
              updateAllBooks(books.filter((b) => b.id !== id));
              if (user) {
                deleteFirestoreBook(user.uid, id).catch(() => {});
              }
            }}
          />
        )}

        {showSplash && (
          <Animated.View style={[styles.splashOverlay, { opacity: splashOpacity }]}>
            <View style={styles.splashCard}>
              <Image
                source={require("./assets/logo.jpeg")}
                style={styles.splashLogo}
              />
              <Text style={styles.splashTitle}>PustakaHQ</Text>
              <View style={styles.splashBar} />
              <Text style={styles.splashSubtitle}>
                Simple, private book wishlist
              </Text>
            </View>
          </Animated.View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: Palette.navy,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  splashCard: {
    alignItems: "center",
    gap: 12,
  },
  splashLogo: {
    width: 104,
    height: 104,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Palette.iceBlue,
  },
  splashTitle: {
    color: Palette.mint,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  splashBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Palette.red,
  },
  splashSubtitle: {
    color: Palette.iceBlue,
    fontSize: 14,
    fontWeight: "500",
  },
});
