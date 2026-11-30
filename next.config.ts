import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  agentRules: false,
  async redirects() {
    return [
      { source: '/site', destination: '/', permanent: true },
      { source: '/me', destination: '/progress', permanent: true },
      { source: '/preferences', destination: '/settings', permanent: true },
      { source: '/privacy', destination: '/settings/privacy', permanent: true },
      { source: '/settings/about', destination: '/about', permanent: true },
      { source: '/settings/class', destination: '/teacher', permanent: true },
      { source: '/pupils/:id/notebook', destination: '/pupils/:id?caderno=fatos', permanent: true },
      { source: '/pupils/:id/exams', destination: '/pupils/:id?caderno=provas', permanent: true },
      { source: '/pupils/:id/diploma', destination: '/pupils/:id?caderno=diploma', permanent: true },
      { source: '/pupils/:id/settings', destination: '/pupils/:id', permanent: true },
    ]
  },
}

export default nextConfig
