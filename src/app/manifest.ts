import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ZAOKI",
    short_name: "ZAOKI",
    description: "Offres d'emploi, de stage et de premier emploi au Congo-Brazzaville.",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f4ee",
    theme_color: "#223820",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
