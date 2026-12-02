import type { NextConfig } from "next";

// The /parity/[slug] tooling route (Figma ↔ code parity sheets) is a dev tool.
// Its page file uses the `.parity.tsx` extension, so it's only part of a build
// when PARITY=1 is set (`npm run parity:build`). Production builds don't contain it.
const pageExtensions = ["tsx", "ts", "jsx", "js"];
if (process.env.PARITY === "1") pageExtensions.unshift("parity.tsx");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions,
  // The registry JSON in public/r is served as static files for `npx shadcn add`.
  async headers() {
    return [{ source: "/r/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] }];
  },
};

export default nextConfig;
