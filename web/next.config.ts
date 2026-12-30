import type { NextConfig } from "next";

// The browser only talks to this site; Next.js passes /api calls on to the API.
const api = process.env.API_URL ?? "http://127.0.0.1:8000";

const config: NextConfig = {
  devIndicators: false,
  rewrites: async () => [{ source: "/api/:path*", destination: `${api}/:path*` }],
};

export default config;
