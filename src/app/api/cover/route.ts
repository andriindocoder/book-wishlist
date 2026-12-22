import { NextRequest, NextResponse } from "next/server";

const USER_AGENT = "PustakaBookWishlist/1.0 (https://book-wishlist.appcentrum.com)";
const MAX_CACHE_ENTRIES = 250;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

interface CachedImage {
  data: ArrayBuffer;
  contentType: string;
}

const coverCache = new Map<string, CachedImage>();

function isSafeExternalUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url")?.trim() ?? "";
  const target = isSafeExternalUrl(rawUrl);

  if (!target) {
    return new NextResponse("Invalid image URL", { status: 400 });
  }

  const cacheKey = target.toString();
  const cached = coverCache.get(cacheKey);
  if (cached) {
    return new NextResponse(cached.data, {
      status: 200,
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  try {
    const upstream = await fetch(cacheKey, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "image/*",
      },
      next: { revalidate: 86400 * 30 },
    });

    if (!upstream.ok) {
      return new NextResponse("Upstream image error", { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Not an image", { status: 415 });
    }

    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
      return new NextResponse("Image size out of bounds", { status: 413 });
    }

    if (coverCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = coverCache.keys().next().value;
      if (oldestKey) coverCache.delete(oldestKey);
    }
    coverCache.set(cacheKey, { data: buffer, contentType });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Failed to load image", { status: 502 });
  }
}
