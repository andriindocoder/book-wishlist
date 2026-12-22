import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookDetailClient } from "@/components/BookDetailClient";
import { getDictionary, isValidLocale } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const dict = getDictionary(locale);

  return {
    title: `${dict.nav.myBooks} — ${dict.app.name}`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  return <BookDetailClient locale={locale} bookId={id} dict={dict} />;
}
