import type { Modo } from '../types'

interface Props {
  novaConversa: () => void
  modo: Modo
  trocarModo: (modo: Modo) => void
  carregando: boolean
  abrirHistorico: () => void
}

function ChatHeader({ novaConversa, modo, trocarModo, carregando, abrirHistorico }: Props) {
  return (
    <header className="chat-header">
      <h1>Chat</h1>
      <div className="chat-acoes">
        <button type="button" className="secundario botao-historico" onClick={abrirHistorico}>
          Histórico
        </button>
        <select
          value={modo}
          onChange={(e) => trocarModo(e.target.value as Modo)}
          disabled={carregando}
        >
          <option value="monitor">Monitor</option>
          <option value="forja">Forja</option>
          <option value="portal">Portal</option>
        </select>
        <button type="button" className="secundario" onClick={novaConversa}>
          Nova conversa
        </button>
      </div>
    </header>
  )
}

export default ChatHeader