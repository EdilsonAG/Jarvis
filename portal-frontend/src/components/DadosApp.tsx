import type { App } from '../types'

function DadosApp({ app }: { app: App }) {
  return (
    <dl className="app-dados">
      <dt>Containers</dt>
      <dd>{app.containers}</dd>
      <dt>CPU</dt>
      <dd>{app.cpu === null ? 'sem dados' : `${app.cpu.toFixed(1)}%`}</dd>
      <dt>Memória</dt>
      <dd>{app.memoriaMb === null ? 'sem dados' : `${app.memoriaMb.toFixed(1)} MB`}</dd>
    </dl>
  )
}

export default DadosApp
