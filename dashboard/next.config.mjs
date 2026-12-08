/** @type {import('next').NextConfig} */
const nextConfig = {
  /* ── Allowed Dev Origins (for local network testing) ── */
  allowedDevOrigins: (process.env.DASHBOARD_DEV_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  /* ── Image Optimization ── */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.tile.openstreetmap.org',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },

  /* ── Environment Variable Exposure ── */
  env: {
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  },

  /* ── Headers (CORS for API routes) ── */
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },

  /* ── Redirects ── */
  async redirects() {
    return [
      {
        source: '/admin',
        has: [{ type: 'cookie', key: 'auth_token', value: undefined }],
        destination: '/admin/login',
        permanent: false,
        missing: [{ type: 'cookie', key: 'auth_token' }],
      },
    ];
  },
};

export default nextConfig;
