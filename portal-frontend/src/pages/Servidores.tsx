import CardServidor from '../components/CardServidor.tsx'
import { useServidores } from '../hooks/useServidores.ts'
import './Servidores.css'

function Servidores() {
  const { servidores, atualizadoEm, erro } = useServidores()

  return (
    <main className="servidores">
      <header className="servidores-topo">
        <h1>Servidores</h1>
        <span>
          {atualizadoEm
            ? `Última atualização: ${atualizadoEm.toLocaleTimeString('pt-BR')}`
            : 'Aguardando dados...'}
        </span>
      </header>

      {erro && <p className="servidores-erro">Falha ao consultar o Prometheus: {erro}</p>}
      {atualizadoEm && servidores.length === 0 && <p>Nenhum servidor encontrado.</p>}

      <div className="servidores-grade">
        {servidores.map((servidor) => (
          <CardServidor key={servidor.host} servidor={servidor} />
        ))}
      </div>
    </main>
  )
}

export default Servidores
