/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.PATHUP_V2_PRIVATE_PILOT === 'serving' ? { distDir: '.next/private-pilot' } : {}),
  trailingSlash: true, // Matches Django's default APPEND_SLASH=True behavior
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
        pathname: '/media/**', // Allow all media assets from Django
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.ngrok-free.dev',
        pathname: '/**', // Allow media through ngrok
      },
      {
        protocol: 'https',
        hostname: 'api.pathup.in',
        pathname: '/**', // Allow media from the VPS API
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
        ],
      },
    ];
  },
};

export default nextConfig;

