'use client'

import { Icon } from '../components/icon/Icon'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="empty">
      <span className="empty-mark">
        <Icon name="warning" />
      </span>
      <h1>Algo Deu Errado</h1>
      <p className="muted">A página não carregou. Os seus pupilos continuam guardados neste navegador.</p>
      <button type="button" className="primary" onClick={reset}>
        Tentar de Novo
      </button>
    </main>
  )
}
