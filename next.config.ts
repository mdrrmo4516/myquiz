import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // TypeScript errors now fail the build (no longer silently ignored).
  typescript: {
    ignoreBuildErrors: false,
  },
  // Re-enabled — surfaces effect-cleanup bugs that only appear in production.
  reactStrictMode: true,
  // Allow connections from any host on the LAN (not just localhost)
  // This is essential for offline LAN deployment where other devices
  // connect via the host machine's local IP (e.g., http://192.168.1.10:3000)
  allowedDevOrigins: ['*'],
  experimental: {
    // Enable for better LAN performance
    optimizePackageImports: ['lucide-react'],
  },
};

export default nextConfig;
