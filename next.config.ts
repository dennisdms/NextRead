import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server (.next/standalone) so the container image is a
  // slim Node runtime with only the traced dependencies.
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
