import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  agentRules: false,
  async redirects() {
    return [
      { source: '/me', destination: '/progress', permanent: true },
      { source: '/progress/achievements', destination: '/progress#conquistas', permanent: true },
      { source: '/progress/levels', destination: '/progress#niveis', permanent: true },
      { source: '/preferences', destination: '/settings', permanent: true },
      { source: '/privacy', destination: '/settings#privacidade', permanent: true },
      { source: '/settings/privacy', destination: '/settings#privacidade', permanent: true },
      { source: '/settings/voice', destination: '/settings#voz', permanent: true },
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
