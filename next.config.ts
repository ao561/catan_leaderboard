import type { NextConfig } from "next";

// Let next/image optimise board photos from this project's Supabase Storage (and nothing else).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const boardPhotos = supabaseUrl
  ? [new URL(`${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/board-photos/**`)]
  : [];

const nextConfig: NextConfig = {
  images: { remotePatterns: boardPhotos },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
