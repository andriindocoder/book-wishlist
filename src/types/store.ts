export interface OnlineStore {
  id: string;
  name: string;
  searchUrlTemplate: string; // e.g. "https://www.gramedia.com/search?q={query}"
  order: number;
  updatedAt: string;
}
