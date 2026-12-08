import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Greenway World Tours",
    short_name: "Greenway",
    description: "Private, tailor-made Sri Lanka tours and complete travel solutions.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F7F2",
    theme_color: "#17352D",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
