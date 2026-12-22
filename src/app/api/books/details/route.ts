import { NextRequest, NextResponse } from "next/server";

const USER_AGENT = "PustakaBookWishlist/1.0 (https://pustaka.app)";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

interface WorkCacheEntry {
  expiresAt: number;
  description: string;
  coverUrl: string;
}

const workCache = new Map<string, WorkCacheEntry>();

function extractDescription(raw: unknown): string {
  if (typeof raw === "string") {
    return raw.trim();
  }
  if (
    raw &&
    typeof raw === "object" &&
    "value" in raw &&
    typeof (raw as { value: unknown }).value === "string"
  ) {
    return (raw as { value: string }).value.trim();
  }
  return "";
}

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key")?.trim() ?? "";

  // Only allow safe Open Library work/edition paths
  if (!/^\/(works|books)\/OL[A-Za-z0-9]+$/.test(key)) {
    return NextResponse.json(
      { error: "Invalid Open Library key", description: "", coverUrl: "" },
      { status: 400 }
    );
  }

  const cached = workCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({
      description: cached.description,
      coverUrl: cached.coverUrl,
      cached: true,
    });
  }

  try {
    const res = await fetch(`https://openlibrary.org${key}.json`, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { description: "", coverUrl: "" },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      description?: unknown;
      covers?: number[];
    };

    const description = extractDescription(data.description);
    const firstCoverId =
      Array.isArray(data.covers) && data.covers.length > 0 && data.covers[0] > 0
        ? data.covers[0]
        : null;
    const coverUrl = firstCoverId
      ? `https://covers.openlibrary.org/b/id/${firstCoverId}-L.jpg`
      : "";

    if (workCache.size > 500) {
      const firstKey = workCache.keys().next().value;
      if (firstKey) workCache.delete(firstKey);
    }
    workCache.set(key, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      description,
      coverUrl,
    });

    return NextResponse.json({ description, coverUrl, cached: false });
  } catch {
    return NextResponse.json(
      { description: "", coverUrl: "" },
      { status: 502 }
    );
  }
}
