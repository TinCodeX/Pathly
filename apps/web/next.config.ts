import type { NextConfig } from 'next';
import { API_PREFIX } from '@pathly/shared';

const apiPort = process.env.API_PORT ?? '4000';
const apiInternalOrigin = process.env.API_INTERNAL_ORIGIN ?? `http://localhost:${apiPort}`;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@pathly/shared'],
  env: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL ?? API_PREFIX,
  },
  async rewrites() {
    if (process.env.NODE_ENV === 'production') {
      return [];
    }
    return [
      {
        source: `${API_PREFIX}/:path*`,
        destination: `${apiInternalOrigin}${API_PREFIX}/:path*`,
      },
    ];
  },
};

export default nextConfig;
