import { ImageResponse } from "next/og";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/i18n";

export const runtime = "edge";
export const alt = "Pustaka — Simple Book Wishlist";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#F9F9F7",
          color: "#1A1C1B",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              backgroundColor: "#083428",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            P
          </div>
          <div
            style={{
              fontSize: "34px",
              fontWeight: 700,
              color: "#083428",
            }}
          >
            {dict.app.name}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "54px",
              fontWeight: 700,
              lineHeight: 1.15,
              color: "#1A1C1B",
            }}
          >
            {dict.landing.heroTitle}
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#414845",
            }}
          >
            {dict.app.tagline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "22px",
            color: "#083428",
            fontWeight: 600,
          }}
        >
          <span>{dict.books.tabs.want_to_buy}</span>
          <span>·</span>
          <span>{dict.books.tabs.want_to_read}</span>
          <span>·</span>
          <span>{dict.books.tabs.done}</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
