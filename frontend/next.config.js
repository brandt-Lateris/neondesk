/** @type {import('next').NextConfig} */
const nextConfig = {
  // Base path for deployment behind laterisgrp.com/neondesk
  basePath: '/neondesk',

  // Standalone output for Docker deployment (ECS Fargate)
  output: 'standalone',

  // Proxy API calls to the Express backend in development.
  // In production, the ALB handles routing /neondesk/api/* to the backend.
  async rewrites() {
    if (process.env.NODE_ENV === 'production') {
      // In production, ALB routes API calls — no rewrites needed.
      return [];
    }
    // In local development, proxy /api/* to the Express backend.
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001';
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },

  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Optimize production builds
  poweredByHeader: false,

  // Configure image domains if needed in the future
  images: {
    unoptimized: true, // No external images in this demo app
  },
};

module.exports = nextConfig;
