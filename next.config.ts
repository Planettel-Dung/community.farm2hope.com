import type { NextConfig } from "next";

const wordpressHostname = process.env.WORDPRESS_HOSTNAME;
const wordpressUrl = process.env.WORDPRESS_URL;
const wordpressOrigin = wordpressUrl ? new URL(wordpressUrl) : undefined;

const nextConfig: NextConfig = {
  // Standalone is for Docker/Railway; Vercel handles its own tracing/standalone
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  images: {
    remotePatterns: [
      ...(wordpressHostname
        ? [
            {
              protocol:
                wordpressOrigin?.protocol === "http:"
                  ? ("http" as const)
                  : ("https" as const),
              hostname: wordpressHostname,
              port: wordpressOrigin?.port ?? "",
              pathname: "/**",
            },
          ]
        : []),
      {
        protocol: "https" as const,
        hostname: "farm2hope.com",
        port: "",
        pathname: "/wp-content/uploads/**",
      },
    ],
  },
  async redirects() {
    if (!wordpressUrl) {
      return [];
    }
    return [
      {
        source: "/admin",
        destination: `${wordpressUrl}/wp-admin`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
