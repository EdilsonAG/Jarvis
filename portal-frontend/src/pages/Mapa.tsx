import { useState } from 'react'
import { Controls, Panel, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import NoContainer from '../components/NoContainer.tsx'
import NoGrupo from '../components/NoGrupo.tsx'
import PainelContainer from '../components/PainelContainer.tsx'
import { useMapa } from '../hooks/useMapa.ts'
import type { Tema } from '../types'
import './Mapa.css'

// Fora do componente para o React Flow não recriar os nós a cada renderização
const tiposDeNo = { grupo: NoGrupo, container: NoContainer }

function Mapa({ tema }: { tema: Tema }) {
  const { nos, ligacoes, aoMudarNos, atualizadoEm, erro } = useMapa()
  const [selecionado, setSelecionado] = useState<string | null>(null)

  // Guarda só o id, para o painel acompanhar as atualizações
  const no = nos.find((n) => n.id === selecionado)
  const container = no?.type === 'container' ? no.data : null

  return (
    <main className="mapa">
      {!atualizadoEm && (
        <p className="mapa-aviso">
          {erro ? `Falha ao consultar o Prometheus: ${erro}` : 'Aguardando dados...'}
        </p>
      )}

      {/* Só monta com os dados prontos, para o fitView enquadrar o mapa uma única vez */}
      {atualizadoEm && (
        <ReactFlow
          nodes={nos}
          edges={ligacoes}
          nodeTypes={tiposDeNo}
          onNodesChange={aoMudarNos}
          onNodeClick={(_, clicado) =>
            setSelecionado(clicado.type === 'container' ? clicado.id : null)
          }
          onPaneClick={() => setSelecionado(null)}
          nodesConnectable={false}
          deleteKeyCode={null}
          forceColorMode={tema === 'escuro' ? 'dark' : 'light'}
          minZoom={0.2}
          fitView
        >
          <Controls showInteractive={false} />
          <Panel position="top-center" className="mapa-status">
            <span>Última atualização: {atualizadoEm.toLocaleTimeString('pt-BR')}</span>
            {erro && <p className="mapa-erro">Falha ao consultar o Prometheus: {erro}</p>}
          </Panel>
        </ReactFlow>
      )}

      {container && <PainelContainer container={container} aoFechar={() => setSelecionado(null)} />}
    </main>
  )
}

export default Mapa
