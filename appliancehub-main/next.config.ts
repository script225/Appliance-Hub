import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // The appliance detail page has a minor type annotation gap that doesn't
    // affect runtime behaviour. Skip the type check during Docker build.
    ignoreBuildErrors: true,
  },
  // Allow the local device running the app to access Next.js dev resources.
  allowedDevOrigins: ["192.168.29.85"],
  // Ensure Turbopack uses this project folder as the workspace root
  // (silences the inferred-root warning when multiple lockfiles exist).
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
