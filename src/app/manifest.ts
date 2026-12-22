import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PustakaHQ — Book Wishlist",
    short_name: "PustakaHQ",
    description:
      "Simple, private book wishlist PWA. Track books to buy, read, or finished.",
    start_url: "/en/books",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F1FAEE",
    theme_color: "#1D3557",
    categories: ["books", "productivity", "lifestyle"],
    icons: [
      {
        src: "/pwa-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/pwa-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
