import ChatHeader from '../components/ChatHeader.tsx'
import Composer from '../components/Composer.tsx'
import MessageList from '../components/MessageList.tsx'
import { useChat } from '../hooks/useChat.ts'
import './Chat.css'

function Chat() {
  const { mensagens, carregando, enviar, novaConversa, modo, trocarModo } = useChat()

  return (
    <div className="chat">
      <ChatHeader
        novaConversa={novaConversa}
        modo={modo}
        trocarModo={trocarModo}
        carregando={carregando}
      />
      <MessageList mensagens={mensagens} carregando={carregando} />
      <Composer carregando={carregando} enviar={enviar} />
    </div>
  )
}

export default Chat