import { useHistorico } from '../hooks/useHistorico.ts'
import type { Modo } from '../types'

interface Props {
  modo: Modo
  carregando: boolean
  sessaoAtiva: string | null
  aberto: boolean
  abrirConversa: (id: string) => void
  fechar: () => void
}

const formato = new Intl.RelativeTimeFormat('pt-BR', { style: 'short' })

// Ex.: "há 2 h"
function dataRelativa(data: string) {
  const minutos = Math.floor((Date.now() - new Date(data).getTime()) / 60_000)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return formato.format(-minutos, 'minute')
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return formato.format(-horas, 'hour')
  return formato.format(-Math.floor(horas / 24), 'day')
}

function PainelHistorico({ modo, carregando, sessaoAtiva, aberto, abrirConversa, fechar }: Props) {
  const { sessoes, erro, buscando, recentesPrimeiro, alternarOrdem } = useHistorico(
    modo,
    carregando,
  )

  return (
    <section className={aberto ? 'historico aberto' : 'historico'}>
      <div className="historico-topo">
        <h2>Histórico</h2>
        <button type="button" className="secundario historico-fechar" onClick={fechar}>
          Fechar
        </button>
      </div>

      <button
        type="button"
        className="secundario historico-ordem"
        title="Alternar a ordem"
        onClick={alternarOrdem}
      >
        ⇅ {recentesPrimeiro ? 'Mais recentes primeiro' : 'Mais antigas primeiro'}
      </button>

      {buscando &&<p className="historico-aviso">Carregando…</p>}
      {erro && <p className="historico-aviso">Falha ao carregar o histórico: {erro}</p>}
      {!buscando && !erro && sessoes.length === 0 && (
        <p className="historico-aviso">Nenhuma conversa neste modo.</p>
      )}

      <ul>
        {sessoes.map((sessao) => (
          <li key={sessao.id}>
            <button
              type="button"
              className={sessao.id === sessaoAtiva ? 'ativa' : undefined}
              aria-current={sessao.id === sessaoAtiva}
              // Trocar no meio de uma resposta a interromperia
              disabled={carregando}
              title={sessao.titulo}
              onClick={() => abrirConversa(sessao.id)}
            >
              <span className="historico-titulo">{sessao.titulo}</span>
              <span className="historico-data">{dataRelativa(sessao.atualizadaEm)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default PainelHistorico
