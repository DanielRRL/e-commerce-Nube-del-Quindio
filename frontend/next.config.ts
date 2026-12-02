import path from "node:path";
import type { NextConfig } from "next";

const apiInternalURL =
  process.env.API_INTERNAL_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiInternalURL}/api/:path*`,
      },
      {
        source: "/media/:path*",
        destination: `${apiInternalURL}/media/:path*`,
      },
    ];
  },
};

export default nextConfig;
