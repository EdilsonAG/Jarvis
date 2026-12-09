import { useState, type SubmitEvent } from 'react'

interface Props {
  carregando: boolean
  enviar: (pergunta: string) => void
}

function Composer({ carregando, enviar }: Props) {
  const [texto, setTexto] = useState('')

  function aoEnviar(evento: SubmitEvent) {
    evento.preventDefault()
    if (!texto.trim() || carregando) return
    enviar(texto.trim())
    setTexto('')
  }

  return (
    <form className="composer" onSubmit={aoEnviar}>
      <input
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        placeholder="Pergunte ao Jarvis"
        autoFocus
      />
      <button type="submit" disabled={carregando || !texto.trim()}>
        Enviar
      </button>
    </form>
  )
}

export default Composer
