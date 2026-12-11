/** @type {import('next').NextConfig} */
const nextConfig = {
  // The browser tests build into their own folder. See playwright.config.ts.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Mock APIs moved under their own service. Keep old links working.
  async redirects() {
    return [
      {
        source: "/app/api-builder",
        destination: "/app/mock-apis/new",
        permanent: true,
      },
    ];
  },
  // DiceBear can export avatars as PNG/JPEG using these native packages. We only
  // use SVG avatars, and webpack can't bundle native binaries, so leave them out.
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@resvg/resvg-js": false,
      sharp: false,
      "exiftool-vendored": false,
    };
    return config;
  },
};

export default nextConfig;
