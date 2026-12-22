export function getGramediaSearchUrl(title: string): string {
  const query = encodeURIComponent(title.trim());
  return `https://www.gramedia.com/search?q=${query}`;
}

export function getTokopediaSearchUrl(title: string): string {
  const query = encodeURIComponent(title.trim());
  return `https://www.tokopedia.com/search?st=product&q=${query}`;
}

export function formatIdr(amount: number | null): string {
  if (amount === null || Number.isNaN(amount) || amount < 0) return "";
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(amount))}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
