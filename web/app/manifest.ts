import type { MetadataRoute } from "next";

// Makes the site installable. Once installed on Android, it appears in the Share menu.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SpeakSpark",
    short_name: "SpeakSpark",
    description: "Daily spoken English practice for students",
    start_url: "/",
    display: "standalone",
    background_color: "#4a1d6b",
    theme_color: "#4a1d6b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    share_target: { action: "/", method: "GET", params: { title: "title", text: "text", url: "url" } },
  };
}
