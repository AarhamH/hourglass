import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@hourglass/core", "@hourglass/schema"],
};

export default nextConfig;
