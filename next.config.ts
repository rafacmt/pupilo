import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  agentRules: false,
  async redirects() {
    return [
      { source: '/me', destination: '/progress', permanent: true },
      { source: '/preferences', destination: '/settings', permanent: true },
      { source: '/privacy', destination: '/settings/privacy', permanent: true },
      { source: '/about', destination: '/settings/about', permanent: true },
    ]
  },
}

export default nextConfig
