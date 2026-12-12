import type { Modo } from '../types'

interface Props {
  novaConversa: () => void
  modo: Modo
  trocarModo: (modo: Modo) => void
  carregando: boolean
}

function ChatHeader({ novaConversa, modo, trocarModo, carregando }: Props) {
  return (
    <header className="chat-header">
      <h1>Jarvis</h1>
      <div className="chat-acoes">
        <select
          value={modo}
          onChange={(e) => trocarModo(e.target.value as Modo)}
          disabled={carregando}
        >
          <option value="monitor">Monitor</option>
          <option value="forja">Forja</option>
          <option value="portal">Portal</option>
        </select>
        <button type="button" onClick={novaConversa}>
          Nova conversa
        </button>
      </div>
    </header>
  )
}

export default ChatHeader