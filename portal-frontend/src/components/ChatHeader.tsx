import { useModos } from '../hooks/useModos.ts'
import type { Modo } from '../types'

const NOMES_MODOS: Record<string, string> = {
  monitor: 'Monitor',
  forja: 'Forja',
  portal: 'Portal',
  clipsxa: 'ClipsXa',
  animinho: 'Animinho',
}

function nomeModo(modo: Modo) {
  return NOMES_MODOS[modo] ?? modo.charAt(0).toUpperCase() + modo.slice(1)
}

interface Props {
  novaConversa: () => void
  modo: Modo
  trocarModo: (modo: Modo) => void
  carregando: boolean
  abrirHistorico: () => void
}

function ChatHeader({ novaConversa, modo, trocarModo, carregando, abrirHistorico }: Props) {
  const modos = useModos()

  return (
    <header className="chat-header">
      <h1>Chat</h1>
      <div className="chat-acoes">
        <button type="button" className="secundario botao-historico" onClick={abrirHistorico}>
          Histórico
        </button>
        <select
          value={modo}
          onChange={(e) => trocarModo(e.target.value)}
          disabled={carregando}
        >
          {modos.map((opcao) => (
            <option key={opcao} value={opcao}>
              {nomeModo(opcao)}
            </option>
          ))}
        </select>
        <button type="button" className="secundario" onClick={novaConversa}>
          Nova conversa
        </button>
      </div>
    </header>
  )
}

export default ChatHeader