/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@shipflow/ui',
    '@shipflow/auth',
    '@shipflow/api',
    '@shipflow/db',
    '@shipflow/ai',
    '@shipflow/github',
    '@shipflow/billing',
    '@shipflow/inngest',
    '@shipflow/config',
  ],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
