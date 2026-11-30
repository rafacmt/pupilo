'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="empty">
      <span className="empty-mark">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 8v5M12 16.5v.01M10.3 4.3L2.6 17.5a2 2 0 001.7 3h15.4a2 2 0 001.7-3L13.7 4.3a2 2 0 00-3.4 0z" />
        </svg>
      </span>
      <h1>Algo Deu Errado</h1>
      <p className="muted">A página não carregou. Os seus pupilos continuam guardados neste navegador.</p>
      <button type="button" className="primary" onClick={reset}>
        Tentar de Novo
      </button>
    </main>
  )
}
