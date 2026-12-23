import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  extractGramediaSlug,
  fetchGramediaProduct,
  fetchOpenLibraryDetails,
  searchOpenLibrary,
  statusLabel,
} from "../storage";
import type { ThemeColors } from "../theme";
import type { AppLocale, BookLanguage, BookStatus, CurrencyCode, OpenLibrarySearchItem } from "../types";

interface Props {
  theme: ThemeColors;
  lang: AppLocale;
  currency: CurrencyCode;
  onBack: () => void;
  onSave: (data: {
    title: string;
    author: string;
    description: string;
    coverUrl: string;
    isbn: string;
    openLibraryKey: string;
    language: BookLanguage;
    status: BookStatus;
    note: string;
    priceIdr: number | null;
    store: string;
  }) => void;
}

const STATUSES: BookStatus[] = ["want_to_buy", "want_to_read", "done"];

export function AddBookScreen({ theme, lang, currency, onBack, onSave }: Props) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<OpenLibrarySearchItem[]>([]);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isbn, setIsbn] = useState("");
  const [olKey, setOlKey] = useState("");
  const [status, setStatus] = useState<BookStatus>("want_to_buy");
  const [bookLang, setBookLang] = useState<BookLanguage>("");
  const [note, setNote] = useState("");
  const [priceText, setPriceText] = useState("");
  const [store, setStore] = useState("");
  const [titleError, setTitleError] = useState(false);

  async function handleSearch() {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setSearching(true);
    try {
      if (extractGramediaSlug(trimmed)) {
        const g = await fetchGramediaProduct(trimmed);
        if (g) {
          if (g.title) setTitle(g.title);
          if (g.author) setAuthor(g.author);
          if (g.coverUrl) setCoverUrl(g.coverUrl);
          if (g.description) setDescription(g.description);
          if (g.isbn) setIsbn(g.isbn);
          if (g.language) setBookLang(g.language);
          if (g.priceIdr !== null) setPriceText(String(g.priceIdr));
          if (g.store) setStore(g.store);
          setTitleError(false);
          setResults([]);
          return;
        }
      }
      const items = await searchOpenLibrary(trimmed);
      setResults(items);
    } finally {
      setSearching(false);
    }
  }

  async function handlePick(item: OpenLibrarySearchItem) {
    setTitle(item.title);
    setAuthor(item.author);
    setCoverUrl(item.coverUrl);
    setIsbn(item.isbn);
    setOlKey(item.key);
    setTitleError(false);
    setResults([]);
    const details = await fetchOpenLibraryDetails(item.key);
    if (details.description) setDescription(details.description);
    if (!item.coverUrl && details.coverUrl) setCoverUrl(details.coverUrl);
  }

  function handleSubmit() {
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    const digits = priceText.replace(/[^\d]/g, "");
    const priceIdr = digits ? Number(digits) : null;
    onSave({
      title,
      author,
      description,
      coverUrl,
      isbn,
      openLibraryKey: olKey,
      language: bookLang,
      status,
      note,
      priceIdr,
      store,
    });
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={[styles.backBtn, { backgroundColor: theme.cardLow, borderColor: theme.border }]}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {lang === "id" ? "Tambah Buku" : "Add Book"}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Open Library Search */}
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            placeholder={lang === "id" ? "Judul, ISBN, atau link Gramedia..." : "Title, ISBN, or Gramedia link..."}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
          />
          <Pressable
            onPress={handleSearch}
            style={[styles.searchBtn, { backgroundColor: theme.primary }]}
          >
            {searching ? (
              <ActivityIndicator color={theme.onPrimary} />
            ) : (
              <Text style={{ color: theme.onPrimary, fontWeight: "700" }}>
                {lang === "id" ? "Cari" : "Search"}
              </Text>
            )}
          </Pressable>
        </View>

        {results.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => handlePick(item)}
            style={[styles.resultCard, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            {item.coverUrl ? (
              <Image source={{ uri: item.coverUrl }} style={styles.resultCover} />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontWeight: "700" }}>{item.title}</Text>
              {item.author ? (
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>{item.author}</Text>
              ) : null}
            </View>
          </Pressable>
        ))}

        {/* Status */}
        <View style={styles.pillRow}>
          {STATUSES.map((st) => {
            const sel = status === st;
            return (
              <Pressable
                key={st}
                onPress={() => setStatus(st)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: sel ? theme.primary : theme.card,
                    borderColor: sel ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: sel ? theme.onPrimary : theme.text, fontSize: 12, fontWeight: "600" }}>
                  {statusLabel(st, lang)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Edition Language */}
        <View style={styles.pillRow}>
          {(["id", "en"] as const).map((ed) => {
            const sel = bookLang === ed;
            return (
              <Pressable
                key={ed}
                onPress={() => setBookLang((prev) => (prev === ed ? "" : ed))}
                style={[
                  styles.pill,
                  {
                    backgroundColor: sel ? theme.primary : theme.card,
                    borderColor: sel ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: sel ? theme.onPrimary : theme.text, fontSize: 12, fontWeight: "600" }}>
                  {ed === "id"
                    ? lang === "id"
                      ? "Indonesia"
                      : "Indonesian"
                    : lang === "id"
                      ? "Inggris"
                      : "English"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            if (t.trim()) setTitleError(false);
          }}
          placeholder={lang === "id" ? "Judul *" : "Title *"}
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.card,
              borderColor: titleError ? theme.accent : theme.border,
              color: theme.text,
            },
          ]}
        />

        <TextInput
          value={author}
          onChangeText={setAuthor}
          placeholder={lang === "id" ? "Penulis" : "Author"}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        />

        <TextInput
          value={coverUrl}
          onChangeText={setCoverUrl}
          placeholder={lang === "id" ? "Tautan gambar sampul (https://...)" : "Cover image link (https://...)"}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        />

        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder={lang === "id" ? "Deskripsi" : "Description"}
          placeholderTextColor={theme.textMuted}
          style={[styles.textarea, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        />

        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={lang === "id" ? "Catatan" : "Note"}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        />

        <View style={styles.searchRow}>
          <TextInput
            value={priceText}
            onChangeText={setPriceText}
            keyboardType="numeric"
            placeholder={lang === "id" ? `Harga (${currency})` : `Price (${currency})`}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
          />
          <TextInput
            value={store}
            onChangeText={setStore}
            placeholder={lang === "id" ? "Toko" : "Store"}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
          />
        </View>

        <Pressable onPress={handleSubmit} style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
          <Text style={{ color: theme.onPrimary, fontSize: 16, fontWeight: "700" }}>
            {lang === "id" ? "Simpan buku" : "Save book"}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  backBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  scroll: { gap: 12, paddingBottom: 40 },
  searchRow: { flexDirection: "row", gap: 8 },
  searchBtn: { height: 48, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  resultCard: { flexDirection: "row", gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  resultCover: { width: 40, height: 58, borderRadius: 4 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 15 },
  textarea: { minHeight: 88, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 14, textAlignVertical: "top" },
  saveBtn: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", marginTop: 8 },
});
