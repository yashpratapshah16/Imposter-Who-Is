import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Imposter: Who Is?",
    short_name: "Imposter",
    description:
      "A fast, minimal, Hinglish-friendly social deduction party game for 3–10 players.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0f19",
    theme_color: "#f59e0b",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
