import type { App } from '../types'

function abrir(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

function CardApp({ app }: { app: App }) {
  return (
    <article className="card-servidor">
      <header>
        <h2>{app.nome}</h2>
        <span className={app.online ? 'status online' : 'status offline'}>
          {app.online ? 'online' : 'offline'}
        </span>
      </header>

      <dl className="app-dados">
        <dt>Containers</dt>
        <dd>{app.containers}</dd>
        <dt>CPU</dt>
        <dd>{app.cpu === null ? 'sem dados' : `${app.cpu.toFixed(1)}%`}</dd>
        <dt>Memória</dt>
        <dd>{app.memoriaMb === null ? 'sem dados' : `${app.memoriaMb.toFixed(1)} MB`}</dd>
      </dl>

      <div className="app-botoes">
        <button onClick={() => abrir(`http://${app.nome}.jarvis.localhost`)}>Abrir app</button>
        <button
          className="secundario"
          onClick={() =>
            abrir(`http://code.jarvis.localhost/?folder=/home/coder/jarvis/apps/${app.nome}`)
          }
        >
          Ver código
        </button>
      </div>
    </article>
  )
}

export default CardApp
