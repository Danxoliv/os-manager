import type { MetadataRoute } from "next";

// Necessário para instalar na Tela de Início (no iPhone, sem isso não há push).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OS Manager",
    short_name: "OS Manager",
    start_url: "/",
    display: "standalone",
    background_color: "#141518",
    theme_color: "#141518",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
