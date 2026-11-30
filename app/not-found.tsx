import Link from 'next/link'

export const metadata = { title: 'Página Não Encontrada · Pupilo' }

export default function NotFound() {
  return (
    <main className="empty">
      <span className="empty-mark" aria-hidden="true">
        404
      </span>
      <h1>Página Não Encontrada</h1>
      <p className="muted">Esse endereço não existe no Pupilo.</p>
      <Link className="primary" href="/">
        Ver Prateleira
      </Link>
    </main>
  )
}
