import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["three"],
  reactStrictMode: true,
  // Cho phép kết nối và Server Actions qua mạng LAN (IP: 192.168.0.23)
  experimental: {
    serverActions: {
      allowedOrigins: ["192.168.0.23:3000", "localhost:3000"],
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
