import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: "/projects/viptour",
        destination: "/projects/buzios-buggy",
        permanent: true,
      },
      {
        source: "/projects/viptour/:path*",
        destination: "/projects/buzios-buggy/:path*",
        permanent: true,
      },
      {
        source: "/Ora",
        destination: "/Ora/",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/Ora/",
        destination: "https://ora-web-two.vercel.app/index.html",
      },
      {
        source: "/Ora/:path*",
        destination: "https://ora-web-two.vercel.app/:path*",
      },
    ];
  },
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
