import { NextRequest, NextResponse } from "next/server";
import type { OpenLibrarySearchItem } from "@/types/book";

const USER_AGENT = "PustakaBookWishlist/1.0 (https://pustaka.app)";
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface CacheEntry {
  expiresAt: number;
  items: OpenLibrarySearchItem[];
}

const searchCache = new Map<string, CacheEntry>();

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  isbn?: string[];
  first_publish_year?: number;
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!query || query.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const normalizedKey = query.toLowerCase();
  const cached = searchCache.get(normalizedKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ items: cached.items, cached: true });
  }

  try {
    const cleanIsbn = query.replace(/[-\s]/g, "");
    const isIsbn = /^(97[89])?\d{9}[\dXx]$/.test(cleanIsbn);

    const url = new URL("https://openlibrary.org/search.json");
    if (isIsbn) {
      url.searchParams.set("isbn", cleanIsbn);
    } else {
      url.searchParams.set("q", query);
    }
    url.searchParams.set(
      "fields",
      "key,title,author_name,cover_i,isbn,first_publish_year"
    );
    url.searchParams.set("limit", "8");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Open Library request failed", items: [] },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { docs?: OpenLibraryDoc[] };
    const docs = Array.isArray(data.docs) ? data.docs : [];

    const items: OpenLibrarySearchItem[] = docs
      .filter((doc) => typeof doc.key === "string" && typeof doc.title === "string")
      .map((doc) => ({
        key: doc.key as string,
        title: (doc.title as string).trim(),
        author: Array.isArray(doc.author_name) && doc.author_name.length > 0
          ? doc.author_name.join(", ")
          : "",
        coverUrl:
          typeof doc.cover_i === "number"
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
            : "",
        isbn:
          Array.isArray(doc.isbn) && doc.isbn.length > 0 ? doc.isbn[0] : "",
        firstPublishYear:
          typeof doc.first_publish_year === "number"
            ? doc.first_publish_year
            : undefined,
      }));

    if (searchCache.size > 300) {
      const firstKey = searchCache.keys().next().value;
      if (firstKey) searchCache.delete(firstKey);
    }
    searchCache.set(normalizedKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      items,
    });

    return NextResponse.json({ items, cached: false });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach Open Library", items: [] },
      { status: 502 }
    );
  }
}
