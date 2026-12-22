import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { CURRENCIES, formatIdr, statusLabel, todayDateString } from "../storage";
import type { User } from "../firebase";
import { Palette, type ThemeColors } from "../theme";
import type { AppLocale, Book, BookStatus, CurrencyCode } from "../types";

interface Props {
  books: Book[];
  user: User | null;
  syncing: boolean;
  theme: ThemeColors;
  dark: boolean;
  lang: AppLocale;
  currency: CurrencyCode;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCycleStatus: (id: string) => void;
  onImportBooks: (imported: Book[]) => void;
  onAddPress: () => void;
  onBookPress: (id: string) => void;
}

const STATUSES: BookStatus[] = ["want_to_buy", "want_to_read", "done"];

function statusColors(status: BookStatus, selected: boolean, theme: ThemeColors) {
  if (selected) {
    if (status === "want_to_buy") return { bg: Palette.red, fg: "#FFFFFF", border: Palette.red };
    if (status === "want_to_read") return { bg: Palette.steelBlue, fg: Palette.mint, border: Palette.steelBlue };
    return { bg: Palette.navy, fg: Palette.mint, border: Palette.navy };
  }
  if (status === "want_to_buy") {
    return { bg: "rgba(230,57,70,0.14)", fg: Palette.red, border: "rgba(230,57,70,0.4)" };
  }
  if (status === "want_to_read") {
    return { bg: "rgba(168,218,220,0.45)", fg: theme.text, border: "rgba(69,123,157,0.45)" };
  }
  return { bg: theme.cardLow, fg: theme.text, border: theme.border };
}

export function MyBooksScreen({
  books,
  user,
  syncing,
  theme,
  dark,
  lang,
  currency,
  onToggleTheme,
  onToggleLang,
  onChangeCurrency,
  onSignIn,
  onSignOut,
  onCycleStatus,
  onImportBooks,
  onAddPress,
  onBookPress,
}: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | BookStatus>("all");
  const [menuVisible, setMenuVisible] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (filter !== "all" && b.status !== filter) return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q);
    });
  }, [books, query, filter]);

  async function handleExport() {
    setMenuVisible(false);
    try {
      const payload = JSON.stringify(
        { version: 1, exportedAt: new Date().toISOString(), books },
        null,
        2
      );
      const path = `${FileSystem.cacheDirectory}pustakahq-books-${todayDateString()}.json`;
      await FileSystem.writeAsStringAsync(path, payload);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: "application/json" });
      } else {
        Alert.alert("Exported", path);
      }
    } catch {
      Alert.alert("Error", "Could not export JSON.");
    }
  }

  async function handleImport() {
    setMenuVisible(false);
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: "application/json" });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const raw = await FileSystem.readAsStringAsync(res.assets[0].uri);
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : parsed?.books;
      if (!Array.isArray(list)) {
        Alert.alert("Error", lang === "id" ? "File JSON tidak valid." : "Invalid JSON file.");
        return;
      }
      const valid = list.filter((x: Book) => x && typeof x.title === "string" && x.title.trim());
      onImportBooks(valid);
      Alert.alert(
        "PustakaHQ",
        lang === "id" ? `Berhasil mengimpor ${valid.length} buku.` : `Imported ${valid.length} book(s).`
      );
    } catch {
      Alert.alert("Error", lang === "id" ? "Gagal membaca file JSON." : "Failed to read JSON file.");
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brand}>
          <Image
            source={require("../../assets/logo.jpeg")}
            style={[styles.logo, { borderColor: theme.border }]}
          />
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {lang === "id" ? "Buku Saya" : "My Books"}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={onToggleTheme}
            style={[styles.iconBtn, { backgroundColor: theme.cardLow, borderColor: theme.border }]}
          >
            <Ionicons name={dark ? "sunny-outline" : "moon-outline"} size={20} color={theme.text} />
          </Pressable>
          <Pressable
            onPress={() => setMenuVisible(true)}
            style={[styles.iconBtn, { backgroundColor: theme.cardLow, borderColor: theme.border }]}
          >
            <Ionicons name="menu-outline" size={20} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Ionicons name="search-outline" size={18} color={theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={lang === "id" ? "Cari judul atau penulis..." : "Search title or author..."}
          placeholderTextColor={theme.textMuted}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      {/* Filter Tags */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        <Pressable
          onPress={() => setFilter("all")}
          style={[
            styles.pill,
            {
              backgroundColor: filter === "all" ? theme.primary : theme.cardLow,
              borderColor: filter === "all" ? theme.primary : theme.border,
            },
          ]}
        >
          <Text style={{ color: filter === "all" ? theme.onPrimary : theme.textMuted, fontSize: 12, fontWeight: "600" }}>
            {lang === "id" ? "Semua" : "All"}
          </Text>
        </Pressable>
        {STATUSES.map((st) => {
          const sel = filter === st;
          const c = statusColors(st, sel, theme);
          return (
            <Pressable
              key={st}
              onPress={() => setFilter((prev) => (prev === st ? "all" : st))}
              style={[styles.pill, { backgroundColor: c.bg, borderColor: c.border }]}
            >
              <Text style={{ color: c.fg, fontSize: 12, fontWeight: "600" }}>
                {statusLabel(st, lang)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: theme.cardLow, borderColor: theme.border }]}>
            <Ionicons name="book-outline" size={32} color={theme.textMuted} />
            <Text style={{ color: theme.textMuted, marginTop: 8 }}>
              {query.trim()
                ? lang === "id"
                  ? "Tidak ada buku yang cocok."
                  : "No books match your search."
                : lang === "id"
                  ? "Belum ada buku di daftar ini."
                  : "No books in your wishlist yet."}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const priceStr = formatIdr(item.priceIdr, currency);
          const meta = [priceStr, item.store].filter(Boolean).join(" · ");
          const tagC = statusColors(item.status, false, theme);

          return (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Pressable onPress={() => onBookPress(item.id)}>
                {item.coverUrl ? (
                  <Image
                    source={{ uri: item.coverUrl }}
                    style={[styles.cover, { borderColor: theme.border, backgroundColor: theme.cardLow }]}
                  />
                ) : (
                  <View style={[styles.coverPlaceholder, { borderColor: theme.border, backgroundColor: theme.cardLow }]}>
                    <Ionicons name="book-outline" size={20} color={theme.textMuted} />
                  </View>
                )}
              </Pressable>

              <View style={styles.cardText}>
                <Pressable onPress={() => onBookPress(item.id)}>
                  <Text numberOfLines={2} style={[styles.bookTitle, { color: theme.text }]}>
                    {item.title}
                  </Text>
                  {item.author ? (
                    <Text numberOfLines={1} style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}>
                      {item.author}
                    </Text>
                  ) : null}
                </Pressable>

                <View style={styles.bottomRow}>
                  <View style={styles.metaRow}>
                    {meta ? (
                      <Text style={{ color: theme.primary, fontSize: 12, fontWeight: "600" }}>
                        {meta}
                      </Text>
                    ) : null}
                    {item.status === "done" && item.rating ? (
                      <Text style={{ color: Palette.red, fontSize: 12, fontWeight: "700" }}>
                        ★ {item.rating}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.rightBadges}>
                    {item.language ? (
                      <View style={[styles.langBadge, { backgroundColor: theme.badgeBg }]}>
                        <Text style={[styles.langText, { color: theme.badgeText }]}>
                          {item.language.toUpperCase()}
                        </Text>
                      </View>
                    ) : null}
                    <Pressable
                      onPress={() => onCycleStatus(item.id)}
                      style={[styles.pill, { backgroundColor: tagC.bg, borderColor: tagC.border }]}
                    >
                      <Text style={{ color: tagC.fg, fontSize: 11, fontWeight: "600" }}>
                        {statusLabel(item.status, lang)}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Add Book FAB */}
      <Pressable
        onPress={onAddPress}
        style={[styles.fab, { backgroundColor: theme.primary }]}
      >
        <Ionicons name="add" size={20} color={theme.onPrimary} />
        <Text style={{ color: theme.onPrimary, fontSize: 15, fontWeight: "700" }}>
          {lang === "id" ? "Tambah buku" : "Add book"}
        </Text>
      </Pressable>

      {/* Menu Modal */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setMenuVisible(false)}>
          <View style={[styles.modalSheet, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>PustakaHQ</Text>

            <View style={[styles.authCard, { backgroundColor: theme.cardLow, borderColor: theme.border }]}>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                {user
                  ? `${lang === "id" ? "Masuk sebagai" : "Signed in as"} ${user.displayName || user.email || "Google"}`
                  : lang === "id"
                    ? "Penyimpanan lokal (belum masuk)"
                    : "Local storage (not signed in)"}
              </Text>
              {syncing ? (
                <Text style={{ color: theme.primary, fontSize: 11 }}>
                  {lang === "id" ? "Menyinkronkan..." : "Syncing..."}
                </Text>
              ) : null}
              {user ? (
                <Pressable
                  onPress={async () => {
                    setMenuVisible(false);
                    await onSignOut();
                  }}
                  style={[styles.authBtn, { borderColor: theme.border }]}
                >
                  <Ionicons name="log-out-outline" size={18} color={theme.text} />
                  <Text style={{ color: theme.text, fontWeight: "600" }}>
                    {lang === "id" ? "Keluar" : "Sign out"}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={async () => {
                    setMenuVisible(false);
                    try {
                      await onSignIn();
                    } catch (e: unknown) {
                      const msg = e instanceof Error ? e.message : "Sign-in canceled";
                      Alert.alert("Google Sign-In", msg);
                    }
                  }}
                  style={[styles.authBtn, { backgroundColor: theme.primary, borderColor: theme.primary }]}
                >
                  <Ionicons name="logo-google" size={17} color={theme.onPrimary} />
                  <Text style={{ color: theme.onPrimary, fontWeight: "700" }}>
                    {lang === "id" ? "Masuk dengan Google" : "Sign in with Google"}
                  </Text>
                </Pressable>
              )}
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                {lang === "id" ? "Mata uang" : "Currency"}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {CURRENCIES.map((c) => {
                  const sel = currency === c.code;
                  return (
                    <Pressable
                      key={c.code}
                      onPress={() => onChangeCurrency(c.code)}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: sel ? theme.primary : theme.cardLow,
                          borderColor: sel ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text style={{ color: sel ? theme.onPrimary : theme.text, fontSize: 12, fontWeight: "600" }}>
                        {c.symbol} {c.code}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable onPress={handleExport} style={[styles.menuBtn, { borderColor: theme.border }]}>
              <Ionicons name="download-outline" size={18} color={theme.text} />
              <Text style={{ color: theme.text, fontWeight: "600" }}>
                {lang === "id" ? "Ekspor JSON" : "Export JSON"}
              </Text>
            </Pressable>

            <Pressable onPress={handleImport} style={[styles.menuBtn, { borderColor: theme.border }]}>
              <Ionicons name="cloud-upload-outline" size={18} color={theme.text} />
              <Text style={{ color: theme.text, fontWeight: "600" }}>
                {lang === "id" ? "Impor JSON" : "Import JSON"}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setMenuVisible(false);
                onToggleLang();
              }}
              style={[styles.menuBtn, { borderColor: theme.border }]}
            >
              <Ionicons name="globe-outline" size={18} color={theme.text} />
              <Text style={{ color: theme.text, fontWeight: "600" }}>
                {lang === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 32, height: 32, borderRadius: 8, borderWidth: 1 },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  headerActions: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, height: 46, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: 15 },
  filterScroll: { flexGrow: 0, marginBottom: 12 },
  filterContent: { gap: 8, alignItems: "center", paddingVertical: 2 },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  listContent: { gap: 10, paddingBottom: 90 },
  emptyBox: { padding: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", marginTop: 12 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 },
  cover: { width: 52, height: 78, borderRadius: 6, borderWidth: 1 },
  coverPlaceholder: { width: 52, height: 78, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  cardText: { flex: 1, gap: 3 },
  bookTitle: { fontSize: 15, fontWeight: "700", lineHeight: 20 },
  bottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginTop: 4 },
  rightBadges: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: "auto" },
  langBadge: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 },
  langText: { fontSize: 10, fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  fab: { position: "absolute", left: 16, right: 16, bottom: 20, height: 52, borderRadius: 26, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, elevation: 4 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end", padding: 16 },
  modalSheet: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 10 },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 4 },
  authCard: { padding: 12, borderRadius: 14, borderWidth: 1, gap: 8 },
  authBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 11, borderRadius: 10, borderWidth: 1 },
  menuBtn: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1 },
});
