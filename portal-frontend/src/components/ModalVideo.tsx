import { useEffect, useRef } from 'react'
import { producaoService } from '../services/api.ts'
import type { VideoAgrupado } from '../types'

interface Props {
  projeto: string
  video: VideoAgrupado
  aoFechar: () => void
}

function ModalVideo({ projeto, video, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)

  // showModal dá o fundo escurecido e o fechamento com Esc
  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogo}
      className="modal-video"
      aria-label={video.nome}
      onClose={aoFechar}
      // Clique no fundo cai no próprio dialog; dentro, cai no conteúdo
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
    >
      <div className="modal-video-conteudo">
        <h2>{video.nome}</h2>
        <video src={producaoService.urlVideo(projeto, video.principal.caminho)} controls autoPlay />
        <div className="modal-video-botoes">
          <span>Baixar:</span>
          {video.versoes.map(({ rotulo, arquivo }) => (
            <a
              key={arquivo.caminho}
              className="botao-baixar"
              href={producaoService.urlVideo(projeto, arquivo.caminho)}
              download={arquivo.nome}
              title={arquivo.nome}
            >
              {rotulo}
            </a>
          ))}
          <button type="button" className="secundario" onClick={() => dialogo.current?.close()}>
            Fechar
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default ModalVideo
