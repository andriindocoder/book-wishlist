import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MyBooksClient } from "@/components/MyBooksClient";
import { getDictionary, isValidLocale } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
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

export default async function MyBooksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  return <MyBooksClient locale={locale} dict={dict} />;
}
