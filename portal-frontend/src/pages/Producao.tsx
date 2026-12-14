import { useState } from 'react'
import CardProjeto from '../components/CardProjeto.tsx'
import ModalVideo from '../components/ModalVideo.tsx'
import { useProducao } from '../hooks/useProducao.ts'
import type { Modo, VideoAgrupado } from '../types'
// Mesmo visual da tela de Servidores (topo, card e erro)
import './Servidores.css'
import './Producao.css'

interface Props {
  aoAbrirChat: (modo: Modo) => void
}

function Producao({ aoAbrirChat }: Props) {
  const { projetos, atualizadoEm, erro } = useProducao()
  const [aberto, setAberto] = useState<{ projeto: string; video: VideoAgrupado } | null>(null)

  return (
    <main className="servidores">
      <header className="servidores-topo">
        <h1>Produção</h1>
        <span>
          {atualizadoEm
            ? `Última atualização: ${atualizadoEm.toLocaleTimeString('pt-BR')}`
            : 'Aguardando dados...'}
        </span>
      </header>

      {erro && <p className="servidores-erro">Falha ao buscar a produção: {erro}</p>}
      {atualizadoEm && projetos.length === 0 && <p>Nenhum projeto encontrado.</p>}

      <div className="producao-projetos">
        {projetos.map((projeto) => (
          <CardProjeto
            key={projeto.nome}
            projeto={projeto}
            aoAbrirVideo={(video) => setAberto({ projeto: projeto.nome, video })}
            aoAbrirChat={() => aoAbrirChat(projeto.nome)}
          />
        ))}
      </div>

      {aberto && (
        <ModalVideo
          projeto={aberto.projeto}
          video={aberto.video}
          aoFechar={() => setAberto(null)}
        />
      )}
    </main>
  )
}

export default Producao
