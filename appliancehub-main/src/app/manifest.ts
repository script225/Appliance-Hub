import type { MetadataRoute } from "next";

/**
 * Web app manifest. Lets customers "Add to Home Screen", which iPhones
 * require before a website can send push notifications (iOS 16.4+).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Scana — Smart appliance support",
    short_name: "Scana",
    description: "Help, reminders and warranty for your appliances.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5FF",
    theme_color: "#6366F1",
    icons: [
      { src: "/scana-logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
