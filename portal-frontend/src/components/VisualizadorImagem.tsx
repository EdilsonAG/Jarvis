import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  url: string
  nome: string
  aoFechar: () => void
}

function VisualizadorImagem({ url, nome, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)

  // showModal dá o fechamento com Esc
  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal()
  }, [])

  // Vai para o body porque um <dialog> não pode ficar dentro do <p> da mensagem
  return createPortal(
    <dialog
      ref={dialogo}
      className="visualizador"
      aria-label={nome}
      onClose={aoFechar}
      // O dialog ocupa a tela toda: clique nele mesmo é clique fora da imagem
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
    >
      <img src={url} alt={nome} />
      <a href={url} target="_blank" rel="noreferrer">
        Abrir original
      </a>
    </dialog>,
    document.body,
  )
}

export default VisualizadorImagem
