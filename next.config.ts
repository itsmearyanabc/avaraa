import type { NextConfig } from "next";

/** `npm run build:static` makes plain files for a host without a server, such as GitHub Pages. */
const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isStatic && { output: "export", basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "" }),
  images: isStatic
    ? // These widths match the files tools/build-static.mjs makes.
      {
        loader: "custom",
        loaderFile: "./src/lib/static-image.ts",
        imageSizes: [96, 192, 384],
        deviceSizes: [640, 828, 1200, 1600],
      }
    : {
        formats: ["image/avif", "image/webp"],
        qualities: [60, 75],
        deviceSizes: [360, 430, 640, 768, 1024, 1280, 1600, 1920],
      },
  turbopack: {
    root: import.meta.dirname,
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
