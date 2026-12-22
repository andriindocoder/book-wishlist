"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  LogIn,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useBooks } from "@/components/BooksProvider";
import type { Locale } from "@/i18n";
import { buildStoreSearchUrl } from "@/lib/stores";
import type { OnlineStore } from "@/types/store";

const PRESETS = [
  { name: "Gramedia", template: "https://www.gramedia.com/search?q={query}" },
  { name: "Tokopedia", template: "https://www.tokopedia.com/search?st=product&q={query}" },
  { name: "Shopee", template: "https://shopee.co.id/search?keyword={query}" },
  { name: "Periplus", template: "https://www.periplus.com/p/search?k={query}" },
  { name: "Kinokuniya", template: "https://kinokuniya.co.id/catalogsearch/result/?q={query}" },
];

export function AdminStoresClient({ locale }: { locale: Locale }) {
  const { stores, user, isAdmin, firebaseReady, signIn, saveStore, deleteStore } =
    useBooks();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState("");
  const [orderText, setOrderText] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setEditingId(null);
    setName("");
    setTemplate("");
    setOrderText(String(stores.length + 1));
    setError(null);
  }

  function startEdit(store: OnlineStore) {
    setEditingId(store.id);
    setName(store.name);
    setTemplate(store.searchUrlTemplate);
    setOrderText(String(store.order));
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanTemplate = template.trim();
    if (!cleanName) {
      setError("Store name is required.");
      return;
    }
    if (!cleanTemplate.startsWith("https://")) {
      setError("Search URL template must start with https://");
      return;
    }

    const parsedOrder = Number.parseInt(orderText, 10);
    const order = Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 1;

    const id =
      editingId ||
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      `store-${Date.now()}`;

    setSaving(true);
    try {
      await saveStore({
        id,
        name: cleanName,
        searchUrlTemplate: cleanTemplate,
        order,
        updatedAt: new Date().toISOString(),
      });
      resetForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save store. Check Firestore admin rules."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(store: OnlineStore) {
    if (!window.confirm(`Delete "${store.name}"?`)) return;
    try {
      await deleteStore(store.id);
      if (editingId === store.id) resetForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete store. Check Firestore admin rules."
      );
    }
  }

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto px-5 py-4 gap-5 pb-12">
      <header className="flex items-center gap-3">
        <Link
          href={`/${locale}/books`}
          aria-label="Back"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            Online Stores Admin
          </h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage store search buttons shown on Book Detail
          </p>
        </div>
      </header>

      {!user ? (
        <div className="p-5 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3 text-center">
          <ShieldAlert className="w-8 h-8 mx-auto text-light-error dark:text-dark-error" />
          <p className="text-sm text-light-on-surface dark:text-dark-on-surface">
            Sign in with your admin Google account to manage online stores.
          </p>
          {firebaseReady && (
            <button
              type="button"
              onClick={() => signIn()}
              className="w-full min-h-[46px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-sm flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      ) : !isAdmin ? (
        <div className="p-5 rounded-2xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex flex-col gap-2 text-sm">
          <p className="font-semibold">Admin access required</p>
          <p className="text-xs">
            Signed in as <strong>{user.email}</strong>. Configure{" "}
            <code>NEXT_PUBLIC_ADMIN_EMAIL</code> and <code>firestore.rules</code>{" "}
            with your admin email to enable editing.
          </p>
        </div>
      ) : (
        <>
          {/* Add / Edit Store Form */}
          <form
            onSubmit={handleSave}
            noValidate
            className="p-4 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3"
          >
            <h2 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {editingId ? "Edit Store" : "Add Online Store"}
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setName(p.name);
                    setTemplate(p.template);
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  + {p.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 flex flex-col gap-1">
                <label className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Store Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Gramedia"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={orderText}
                  onChange={(e) => setOrderText(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-sm"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Search URL Template (use <code>{"{query}"}</code>)
              </label>
              <input
                type="text"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                placeholder="https://www.gramedia.com/search?q={query}"
                className="w-full min-h-[44px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs"
              />
            </div>

            {error && (
              <p className="text-xs text-light-error dark:text-dark-error">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[46px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{editingId ? "Update Store" : "Add Store"}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 min-h-[46px] rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Store List */}
          <div className="flex flex-col gap-2.5">
            {stores.map((store) => (
              <div
                key={store.id}
                className="p-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      #{store.order}
                    </span>
                    <p className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {store.name}
                    </p>
                  </div>
                  <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
                    {store.searchUrlTemplate}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={buildStoreSearchUrl(store.searchUrlTemplate, "Laut Bercerita")}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Test ${store.name}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => startEdit(store)}
                    aria-label={`Edit ${store.name}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(store)}
                    aria-label={`Delete ${store.name}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
