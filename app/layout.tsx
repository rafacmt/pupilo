import type { ReactNode } from 'react'
import './globals.css'

export const metadata = { title: 'Pupilo', description: 'Um aluno que só sabe o que você ensinou.' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
