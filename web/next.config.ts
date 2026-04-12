import type { NextConfig } from "next";
import path from "path";

/** When another lockfile exists above this repo, Turbopack can pick the wrong root and miss hoisted deps. */
const monorepoRoot = path.join(__dirname, "..");

const allowedDevOrigins = process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  turbopack: {
    root: monorepoRoot,
  },
  ...(allowedDevOrigins?.length ? { allowedDevOrigins } : {}),
};

export default nextConfig;
