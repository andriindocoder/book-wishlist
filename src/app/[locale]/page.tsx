import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingClient } from "@/components/LandingClient";
import { getDictionary, isValidLocale } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const dict = getDictionary(locale);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const canonicalUrl = `${siteUrl}/${locale}`;

  return {
    title: dict.app.seoTitle,
    description: dict.app.seoDescription,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        id: `${siteUrl}/id`,
        en: `${siteUrl}/en`,
        "x-default": `${siteUrl}/en`,
      },
    },
    openGraph: {
      type: "website",
      locale: locale === "id" ? "id_ID" : "en_US",
      url: canonicalUrl,
      title: dict.app.seoTitle,
      description: dict.app.seoDescription,
      siteName: dict.app.name,
    },
    twitter: {
      card: "summary_large_image",
      title: dict.app.seoTitle,
      description: dict.app.seoDescription,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: dict.app.name,
    url: `${siteUrl}/${locale}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web, Android, iOS",
    inLanguage: locale === "id" ? "id-ID" : "en-US",
    description: dict.app.seoDescription,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "IDR",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingClient locale={locale} dict={dict} />
    </>
  );
}
