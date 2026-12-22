import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pustaka — Book Wishlist",
    short_name: "Pustaka",
    description:
      "Simple, private book wishlist PWA. Track books to buy, read, or finished.",
    start_url: "/id/books",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F9F9F7",
    theme_color: "#083428",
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
