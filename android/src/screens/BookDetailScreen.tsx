import React, { useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  buildStoreSearchUrl,
  formatIdr,
  statusLabel,
  todayDateString,
} from "../storage";
import { Palette, type ThemeColors } from "../theme";
import type { AppLocale, Book, BookLanguage, BookStatus, CurrencyCode, OnlineStore } from "../types";

interface Props {
  book: Book;
  stores: OnlineStore[];
  theme: ThemeColors;
  lang: AppLocale;
  currency: CurrencyCode;
  onBack: () => void;
  onUpdate: (updated: Book) => void;
  onDelete: (id: string) => void;
}

const STATUSES: BookStatus[] = ["want_to_buy", "want_to_read", "done"];

function formatParagraphs(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.includes("\n")) {
    return trimmed.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }
  if (trimmed.length <= 420) return [trimmed];
  const sentences = trimmed.split(/(?<=[.!?])\s+/);
  if (sentences.length <= 3) return [trimmed];
  const out: string[] = [];
  for (let i = 0; i < sentences.length; i += 3) {
    out.push(sentences.slice(i, i + 3).join(" "));
  }
  return out;
}

export function BookDetailScreen({
  book,
  stores,
  theme,
  lang,
  currency,
  onBack,
  onUpdate,
  onDelete,
}: Props) {
  const [note, setNote] = useState(book.note);
  const [review, setReview] = useState(book.review ?? "");
  const [priceText, setPriceText] = useState(book.priceIdr !== null ? String(book.priceIdr) : "");
  const [store, setStore] = useState(book.store);
  const [boughtDate, setBoughtDate] = useState(book.boughtDate ?? "");
  const [startReadDate, setStartReadDate] = useState(book.startReadDate ?? "");
  const [readDate, setReadDate] = useState(book.readDate ?? "");
  const [descExpanded, setDescExpanded] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  function flashSaved() {
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  }

  function handleStatusChange(next: BookStatus) {
    const today = todayDateString();
    const nextBought = next === "want_to_read" && !boughtDate ? today : boughtDate;
    const nextRead = next === "done" && !readDate ? today : readDate;
    setBoughtDate(nextBought);
    setReadDate(nextRead);
    onUpdate({
      ...book,
      status: next,
      boughtDate: nextBought,
      readDate: nextRead,
    });
    flashSaved();
  }

  function handleSaveAll() {
    const digits = priceText.replace(/[^\d]/g, "");
    const parsedPrice = digits ? Number(digits) : null;
    onUpdate({
      ...book,
      note: note.trim(),
      review: review.trim(),
      priceIdr: parsedPrice,
      store: store.trim(),
      priceDate: parsedPrice !== null && !book.priceDate ? todayDateString() : book.priceDate,
      boughtDate: boughtDate.trim(),
      startReadDate: startReadDate.trim(),
      readDate: readDate.trim(),
    });
    onBack();
  }

  function handleDelete() {
    Alert.alert(
      book.title,
      lang === "id" ? "Hapus buku ini?" : "Delete this book?",
      [
        { text: lang === "id" ? "Batal" : "Cancel", style: "cancel" },
        {
          text: lang === "id" ? "Hapus" : "Delete",
          style: "destructive",
          onPress: () => {
            onDelete(book.id);
            onBack();
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={[styles.iconBtn, { backgroundColor: theme.cardLow, borderColor: theme.border }]}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </Pressable>
        <Pressable onPress={handleDelete} style={[styles.iconBtn, { backgroundColor: theme.cardLow, borderColor: theme.border }]}>
          <Ionicons name="trash-outline" size={20} color={theme.accent} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          {book.coverUrl ? (
            <Image source={{ uri: book.coverUrl }} style={[styles.cover, { borderColor: theme.border }]} />
          ) : (
            <View style={[styles.coverPlaceholder, { borderColor: theme.border, backgroundColor: theme.cardLow }]}>
              <Ionicons name="book-outline" size={28} color={theme.textMuted} />
            </View>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.title, { color: theme.text }]}>{book.title}</Text>
            {book.author ? <Text style={{ color: theme.textMuted }}>{book.author}</Text> : null}
            {book.priceIdr !== null ? (
              <Text style={{ color: theme.primary, fontWeight: "700" }}>
                {[formatIdr(book.priceIdr, currency), book.store].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Status pills */}
        <View style={styles.pillRow}>
          {STATUSES.map((st) => {
            const sel = book.status === st;
            return (
              <Pressable
                key={st}
                onPress={() => handleStatusChange(st)}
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
            const sel = book.language === ed;
            return (
              <Pressable
                key={ed}
                onPress={() => {
                  const next: BookLanguage = book.language === ed ? "" : ed;
                  onUpdate({ ...book, language: next });
                  flashSaved();
                }}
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

        {book.description ? (
          <View style={[styles.card, { backgroundColor: theme.cardLow, borderColor: theme.border }]}>
            {(() => {
              const paragraphs = formatParagraphs(book.description);
              const isLong = book.description.length > 480;
              const visible = isLong && !descExpanded ? paragraphs.slice(0, 1) : paragraphs;
              return (
                <View style={{ gap: 10 }}>
                  {visible.map((p, idx) => (
                    <Text key={idx} style={{ color: theme.text, fontSize: 14, lineHeight: 22 }}>
                      {p}
                    </Text>
                  ))}
                  {isLong && (
                    <Pressable onPress={() => setDescExpanded((v) => !v)}>
                      <Text style={{ color: theme.primary, fontSize: 12, fontWeight: "700" }}>
                        {descExpanded
                          ? lang === "id"
                            ? "Tampilkan lebih sedikit"
                            : "Show less"
                          : lang === "id"
                            ? "Baca selengkapnya"
                            : "Read more"}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })()}
          </View>
        ) : null}

        {/* Dynamic Online Store Search Buttons */}
        {stores.map((storeItem, index) => {
          const url = buildStoreSearchUrl(storeItem.searchUrlTemplate, book.title);
          const isPrimary = index === 0;
          const label =
            lang === "id"
              ? `Cek di ${storeItem.name}`
              : `Check on ${storeItem.name}`;
          return (
            <Pressable
              key={storeItem.id}
              onPress={() => Linking.openURL(url)}
              style={
                isPrimary
                  ? [styles.primaryBtn, { backgroundColor: theme.primary }]
                  : [styles.secondaryBtn, { backgroundColor: theme.card, borderColor: theme.border, height: 50 }]
              }
            >
              <Text
                style={{
                  color: isPrimary ? theme.onPrimary : theme.text,
                  fontWeight: "700",
                  fontSize: 15,
                }}
              >
                {label}
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                color={isPrimary ? theme.onPrimary : theme.text}
              />
            </Pressable>
          );
        })}

        {/* Stars & Review for Read books */}
        {book.status === "done" && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.starsHeader}>
              <Text style={{ color: theme.text, fontWeight: "700" }}>
                {lang === "id" ? "Ulasan Anda" : "Your Review"}
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = book.rating !== null && book.rating !== undefined && star <= book.rating;
                  return (
                    <Pressable
                      key={star}
                      onPress={() => {
                        onUpdate({ ...book, rating: book.rating === star ? null : star });
                        flashSaved();
                      }}
                    >
                      <Ionicons
                        name={active ? "star" : "star-outline"}
                        size={22}
                        color={active ? Palette.red : theme.textMuted}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <TextInput
              value={review}
              onChangeText={setReview}
              multiline
              placeholder={lang === "id" ? "Tulis kesan Anda..." : "Write your thoughts..."}
              placeholderTextColor={theme.textMuted}
              style={[styles.textarea, { backgroundColor: theme.cardLow, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        )}

        {/* Dates */}
        {(book.status === "want_to_read" || book.status === "done" || boughtDate || startReadDate || readDate) && (
          <View style={{ gap: 8 }}>
            <View style={styles.row2}>
              <TextInput
                value={boughtDate}
                onChangeText={setBoughtDate}
                placeholder={lang === "id" ? "Tgl beli (YYYY-MM-DD)" : "Bought date (YYYY-MM-DD)"}
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 1, backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={startReadDate}
                onChangeText={setStartReadDate}
                placeholder={lang === "id" ? "Tgl mulai baca" : "Start Read date"}
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 1, backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            {(book.status === "done" || readDate) ? (
              <TextInput
                value={readDate}
                onChangeText={setReadDate}
                placeholder={lang === "id" ? "Tgl selesai baca (YYYY-MM-DD)" : "Finished Read date (YYYY-MM-DD)"}
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              />
            ) : null}
          </View>
        )}

        {/* Price & Store */}
        <View style={styles.row2}>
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

        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          placeholder={lang === "id" ? "Catatan" : "Note"}
          placeholderTextColor={theme.textMuted}
          style={[styles.textarea, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        />

        <Pressable onPress={handleSaveAll} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
          <Text style={{ color: theme.onPrimary, fontWeight: "700", fontSize: 15 }}>
            {savedFlag
              ? lang === "id"
                ? "✓ Tersimpan"
                : "✓ Saved"
              : lang === "id"
                ? "Simpan perubahan"
                : "Save changes"}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  scroll: { gap: 12, paddingBottom: 40 },
  topRow: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  cover: { width: 88, height: 132, borderRadius: 8, borderWidth: 1 },
  coverPlaceholder: { width: 88, height: 132, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "700" },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  primaryBtn: { height: 50, borderRadius: 25, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  secondaryBtn: { height: 46, borderRadius: 23, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  starsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  starsRow: { flexDirection: "row", gap: 4 },
  row2: { flexDirection: "row", gap: 8 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  textarea: { minHeight: 76, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 14, textAlignVertical: "top" },
});
