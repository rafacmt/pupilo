import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  agentRules: false,
  async redirects() {
    return [
      { source: '/me', destination: '/progress', permanent: true },
      { source: '/preferences', destination: '/settings', permanent: true },
      { source: '/privacy', destination: '/settings/privacy', permanent: true },
      { source: '/settings/about', destination: '/about', permanent: true },
      { source: '/settings/class', destination: '/teacher', permanent: true },
    ]
  },
}

export default nextConfig
