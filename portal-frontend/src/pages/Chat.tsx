import { useState } from 'react'
import { createPortal } from 'react-dom'
import ChatHeader from '../components/ChatHeader.tsx'
import Composer from '../components/Composer.tsx'
import MessageList from '../components/MessageList.tsx'
import PainelHistorico from '../components/PainelHistorico.tsx'
import { useChat } from '../hooks/useChat.ts'
import './Chat.css'

interface Props {
  // Elemento da barra lateral onde o histórico é desenhado
  espacoHistorico: HTMLElement | null
}

function Chat({ espacoHistorico }: Props) {
  const {
    mensagens,
    carregando,
    enviar,
    novaConversa,
    modo,
    trocarModo,
    sessaoAtiva,
    abrindo,
    carregarConversa,
  } = useChat()
  const [historicoAberto, setHistoricoAberto] = useState(false)

  function abrirConversa(id: string) {
    setHistoricoAberto(false)
    carregarConversa(id)
  }

  return (
    <div className="chat-pagina">
      {espacoHistorico &&
        createPortal(
          <PainelHistorico
            modo={modo}
            carregando={carregando}
            sessaoAtiva={sessaoAtiva}
            aberto={historicoAberto}
            abrirConversa={abrirConversa}
            fechar={() => setHistoricoAberto(false)}
          />,
          espacoHistorico,
        )}
      <div className="chat">
        <ChatHeader
          novaConversa={novaConversa}
          modo={modo}
          trocarModo={trocarModo}
          carregando={carregando}
          abrirHistorico={() => setHistoricoAberto(true)}
        />
        <MessageList mensagens={mensagens} carregando={carregando} />
        <Composer carregando={carregando || abrindo} enviar={enviar} />
      </div>
    </div>
  )
}

export default Chat
