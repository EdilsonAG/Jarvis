import { useState } from 'react'
import CardApp from '../components/CardApp.tsx'
import { useApps } from '../hooks/useApps.ts'
import DetalheApp from './DetalheApp.tsx'
// Mesmo visual da tela de Servidores (topo, grade, card e status)
import './Servidores.css'
import './Apps.css'

function Apps() {
  const { apps, atualizadoEm, erro } = useApps()
  const [selecionado, setSelecionado] = useState<string | null>(null)

  if (selecionado) {
    return (
      <DetalheApp
        nome={selecionado}
        app={apps.find((app) => app.nome === selecionado)}
        aoVoltar={() => setSelecionado(null)}
      />
    )
  }

  return (
    <main className="servidores">
      <header className="servidores-topo">
        <h1>Apps</h1>
        <span>
          {atualizadoEm
            ? `Última atualização: ${atualizadoEm.toLocaleTimeString('pt-BR')}`
            : 'Aguardando dados...'}
        </span>
      </header>

      {erro && <p className="servidores-erro">Falha ao consultar o Prometheus: {erro}</p>}
      {atualizadoEm && apps.length === 0 && <p>Nenhum app encontrado.</p>}

      <div className="servidores-grade">
        {apps.map((app) => (
          <CardApp key={app.nome} app={app} aoAbrir={() => setSelecionado(app.nome)} />
        ))}
      </div>
    </main>
  )
}

export default Apps
