import { useImperativeHandle, useState, type ClipboardEvent, type DragEvent, type Ref } from 'react'
import { createPortal } from 'react-dom'
import ChatHeader from '../components/ChatHeader.tsx'
import Composer from '../components/Composer.tsx'
import MessageList from '../components/MessageList.tsx'
import PainelHistorico from '../components/PainelHistorico.tsx'
import { useAnexos } from '../hooks/useAnexos.ts'
import { useChat } from '../hooks/useChat.ts'
import type { ControleChat } from '../types'
import './Chat.css'

interface Props {
  // Elemento da barra lateral onde o histórico é desenhado
  espacoHistorico: HTMLElement | null
  ref: Ref<ControleChat>
}

function Chat({ espacoHistorico, ref }: Props) {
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
  const { anexos, adicionar, remover, retirar } = useAnexos()

  function aoColar(evento: ClipboardEvent) {
    const arquivos = evento.clipboardData.files
    // Sem arquivos, é texto: deixa o navegador colar normalmente
    if (arquivos.length === 0) return
    evento.preventDefault()
    adicionar(arquivos)
  }

  // Sem o preventDefault o navegador não deixa soltar, ou abre o arquivo
  function aoArrastar(evento: DragEvent) {
    if (evento.dataTransfer.types.includes('Files')) evento.preventDefault()
  }

  function aoSoltar(evento: DragEvent) {
    if (!evento.dataTransfer.types.includes('Files')) return
    evento.preventDefault()
    adicionar(evento.dataTransfer.files)
  }

  useImperativeHandle(ref, () => ({
    abrirModo(novo) {
      // No mesmo modo, a conversa atual continua
      if (novo !== modo) trocarModo(novo)
    },
  }))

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
      <div
        className="chat"
        onPaste={aoColar}
        onDragEnter={aoArrastar}
        onDragOver={aoArrastar}
        onDrop={aoSoltar}
      >
        <ChatHeader
          novaConversa={novaConversa}
          modo={modo}
          trocarModo={trocarModo}
          carregando={carregando}
          abrirHistorico={() => setHistoricoAberto(true)}
        />
        <MessageList mensagens={mensagens} carregando={carregando} modo={modo} />
        <Composer
          carregando={carregando || abrindo}
          anexos={anexos}
          adicionar={adicionar}
          remover={remover}
          retirar={retirar}
          enviar={enviar}
        />
      </div>
    </div>
  )
}

export default Chat
