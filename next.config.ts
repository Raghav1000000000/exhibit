import type { NextConfig } from "next";

const nextConfig: NextConfig = { outputFileTracingRoot: __dirname, turbopack: { root: __dirname },
  /* config options here */
};

export default nextConfig;
