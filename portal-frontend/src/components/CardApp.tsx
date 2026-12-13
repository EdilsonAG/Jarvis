import DadosApp from './DadosApp.tsx'
import { urlApp, urlCodigo } from '../services/api.ts'
import type { App } from '../types'

function abrir(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

function CardApp({ app, aoAbrir }: { app: App; aoAbrir: () => void }) {
  return (
    <article className="card-servidor card-app">
      <header>
        <h2>
          {/* A área de clique deste botão cobre o card inteiro (ver Apps.css) */}
          <button className="card-app-nome" onClick={aoAbrir}>
            {app.nome}
          </button>
        </h2>
        <span className={app.online ? 'status online' : 'status offline'}>
          {app.online ? 'online' : 'offline'}
        </span>
      </header>

      <DadosApp app={app} />

      <div className="app-botoes">
        <button onClick={() => abrir(urlApp(app.nome))}>Abrir app</button>
        <button className="secundario" onClick={() => abrir(urlCodigo(app.nome))}>
          Ver código
        </button>
      </div>
    </article>
  )
}

export default CardApp
