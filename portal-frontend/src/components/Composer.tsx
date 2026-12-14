import { useRef, useState, type SubmitEvent } from 'react'
import type { Anexo } from '../types'

interface Props {
  carregando: boolean
  anexos: Anexo[]
  adicionar: (arquivos: Iterable<File>) => void
  remover: (anexo: Anexo) => void
  retirar: (enviados: Anexo[]) => void
  enviar: (pergunta: string, anexos: Anexo[]) => Promise<boolean>
}

function Composer({ carregando, anexos, adicionar, remover, retirar, enviar }: Props) {
  const [texto, setTexto] = useState('')
  const [subindo, setSubindo] = useState(false)
  const seletor = useRef<HTMLInputElement>(null)
  const vazio = !texto.trim() && anexos.length === 0

  async function aoEnviar(evento: SubmitEvent) {
    evento.preventDefault()
    if (vazio || carregando || subindo) return

    setSubindo(true)
    if (await enviar(texto.trim(), anexos)) {
      setTexto('')
      retirar(anexos)
    }
    setSubindo(false)
  }

  return (
    <form className="composer" onSubmit={aoEnviar}>
      {anexos.length > 0 && (
        <ul className="miniaturas">
          {anexos.map((anexo) => (
            <li key={anexo.url}>
              <img src={anexo.url} alt={anexo.arquivo.name} />
              <button
                type="button"
                onClick={() => remover(anexo)}
                disabled={subindo}
                aria-label={`Remover ${anexo.arquivo.name}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="composer-linha">
        <input
          ref={seletor}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(evento) => {
            adicionar(evento.target.files ?? [])
            // Permite escolher o mesmo arquivo de novo
            evento.target.value = ''
          }}
        />
        <button
          type="button"
          className="secundario"
          onClick={() => seletor.current?.click()}
          aria-label="Anexar imagens"
          title="Anexar imagens"
        >
          📎
        </button>
        <input
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          readOnly={subindo}
          placeholder="Pergunte ao Jarvis"
          autoFocus
        />
        <button type="submit" disabled={carregando || subindo || vazio}>
          {subindo && anexos.length > 0 ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </form>
  )
}

export default Composer
