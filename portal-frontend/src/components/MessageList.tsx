import { useEffect, useRef } from 'react'
import type { Mensagem, Modo } from '../types'
import Message from './Message.tsx'

interface Props {
  mensagens: Mensagem[]
  carregando: boolean
  modo: Modo
}

function MessageList({ mensagens, carregando, modo }: Props) {
  const fim = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fim.current?.scrollIntoView()
  }, [mensagens])

  return (
    <main className="message-list">
      {mensagens.map((mensagem, i) => (
        <Message
          key={i}
          mensagem={mensagem}
          modo={modo}
          carregando={carregando && i === mensagens.length - 1}
        />
      ))}
      <div ref={fim} />
    </main>
  )
}

export default MessageList
