import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/app", destination: "/app/app.html" }];
  },
};

export default nextConfig;
