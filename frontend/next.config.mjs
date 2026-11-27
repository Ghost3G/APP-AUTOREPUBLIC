const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [{ source: '/uploads/:path*', destination: 'http://localhost:3333/uploads/:path*' }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
