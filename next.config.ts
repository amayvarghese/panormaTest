import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Headers for camera and orientation permissions
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=*, gyroscope=*, accelerometer=*',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
