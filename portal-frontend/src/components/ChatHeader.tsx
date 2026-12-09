interface Props {
  novaConversa: () => void
}

function ChatHeader({ novaConversa }: Props) {
  return (
    <header className="chat-header">
      <h1>Jarvis</h1>
      <button type="button" onClick={novaConversa}>
        Nova conversa
      </button>
    </header>
  )
}

export default ChatHeader
