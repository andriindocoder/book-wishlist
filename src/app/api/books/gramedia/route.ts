import { NextRequest, NextResponse } from "next/server";

const GRAMEDIA_API_BASE = "https://api-service.gramedia.com/api/v2/public";

function extractGramediaSlug(rawInput: string): string | null {
  try {
    const parsed = new URL(rawInput.trim());
    const host = parsed.hostname.toLowerCase();
    if (host !== "www.gramedia.com" && host !== "gramedia.com") {
      return null;
    }
    const match = parsed.pathname.match(/^\/products\/([A-Za-z0-9_-]+)\/?$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url")?.trim() ?? "";
  const slug = extractGramediaSlug(rawUrl);

  if (!slug) {
    return NextResponse.json(
      { error: "Invalid Gramedia product URL" },
      { status: 400 }
    );
  }

  const headers = {
    Origin: "https://www.gramedia.com",
    Referer: "https://www.gramedia.com/",
    Accept: "application/json",
    "User-Agent": "PustakaHQ/1.0 (https://book-wishlist.appcentrum.com)",
  };

  try {
    const [metaRes, variantsRes] = await Promise.all([
      fetch(`${GRAMEDIA_API_BASE}/product-detail-meta/${encodeURIComponent(slug)}`, {
        headers,
        next: { revalidate: 3600 },
      }),
      fetch(`${GRAMEDIA_API_BASE}/product-detail-variants/${encodeURIComponent(slug)}`, {
        headers,
        next: { revalidate: 1800 },
      }),
    ]);

    const metaJson = metaRes.ok ? ((await metaRes.json()) as { data?: Record<string, unknown> }) : null;
    const variantsJson = variantsRes.ok
      ? ((await variantsRes.json()) as { data?: Array<Record<string, unknown>> })
      : null;

    const meta = metaJson?.data;
    const firstVariant =
      Array.isArray(variantsJson?.data) && variantsJson.data.length > 0
        ? variantsJson.data[0]
        : null;

    if (!meta && !firstVariant) {
      return NextResponse.json(
        { error: "Product not found on Gramedia" },
        { status: 404 }
      );
    }

    const title =
      (typeof meta?.title === "string" && meta.title.trim()) ||
      (typeof firstVariant?.title === "string" && firstVariant.title.trim()) ||
      "";
    const author = typeof meta?.author === "string" ? meta.author.trim() : "";
    const description =
      typeof meta?.description === "string"
        ? meta.description.replace(/\r\n/g, "\n").trim()
        : "";

    let coverUrl = "";
    if (Array.isArray(meta?.image) && meta.image.length > 0) {
      const firstImg = meta.image[0] as { image?: unknown };
      if (typeof firstImg?.image === "string") {
        coverUrl = firstImg.image.trim();
      }
    }

    const rawPrice = firstVariant?.final_price ?? firstVariant?.slice_price;
    const priceIdr =
      typeof rawPrice === "number" && Number.isFinite(rawPrice) && rawPrice > 0
        ? Math.round(rawPrice)
        : null;

    let isbn = typeof meta?.isbn === "string" ? meta.isbn.trim() : "";
    let language: "" | "id" | "en" = "";

    const specs = Array.isArray(firstVariant?.specifications)
      ? (firstVariant.specifications as Array<{ label?: unknown; value?: unknown }>)
      : [];
    for (const spec of specs) {
      const label = typeof spec.label === "string" ? spec.label.toLowerCase() : "";
      const val = typeof spec.value === "string" ? spec.value.trim() : "";
      if (!isbn && label === "isbn" && val) {
        isbn = val;
      }
      if (!language && (label === "bahasa" || label === "language") && val) {
        const lower = val.toLowerCase();
        if (lower.includes("indonesia")) language = "id";
        else if (lower.includes("english") || lower.includes("inggris")) language = "en";
      }
    }

    return NextResponse.json({
      title,
      author,
      coverUrl,
      description,
      priceIdr,
      store: "Gramedia",
      isbn,
      language,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach Gramedia right now" },
      { status: 502 }
    );
  }
}
