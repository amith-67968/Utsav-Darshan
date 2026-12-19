/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    // Tree-shake icon imports so only the icons a page uses ship in its bundle.
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    // Hosts next/image may optimize. Poster URLs in the database can be any
    // host, so EventCard only sends these allow-listed hosts through
    // next/image and falls back to a plain <img> for everything else.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
};

export default nextConfig;
