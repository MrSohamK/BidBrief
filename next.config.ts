import type { NextConfig } from "next";

const config: NextConfig = {
  distDir: process.env.BIDBRIEF_TEST_BUILD_DIR || ".next",
  serverExternalPackages: ["pdfjs-dist"],
  outputFileTracingIncludes: {
    "/pdf-worker": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"],
    "/api/process": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"],
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    }];
  },
};
export default config;
