import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the IDE browser preview (served from 127.0.0.1) to load dev assets.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
