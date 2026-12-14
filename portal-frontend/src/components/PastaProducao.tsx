import { useState } from 'react'
import { producaoService } from '../services/api.ts'
import type { PastaVideos, VideoAgrupado } from '../types'

function emMb(bytes: number) {
  return `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

interface Props {
  projeto: string
  pasta: PastaVideos
  comecaAberta: boolean
  aoAbrirVideo: (video: VideoAgrupado) => void
}

function PastaProducao({ projeto, pasta, comecaAberta, aoAbrirVideo }: Props) {
  // Depois de montada, só o clique muda: a atualização automática não mexe
  const [aberta, setAberta] = useState(comecaAberta)

  return (
    <div className="pasta">
      <button
        type="button"
        className="pasta-titulo"
        aria-expanded={aberta}
        onClick={() => setAberta(!aberta)}
      >
        <span aria-hidden="true">{aberta ? '▾' : '▸'}</span>
        <span>{pasta.titulo}</span>
        <span className="pasta-total">
          {pasta.videos.length} {pasta.videos.length === 1 ? 'vídeo' : 'vídeos'}
        </span>
      </button>

      {/* Fechada, não carrega as miniaturas */}
      {aberta && (
        <div className="videos-grade">
          {pasta.videos.map((video) => (
            <button
              key={video.chave}
              type="button"
              className="miniatura"
              onClick={() => aoAbrirVideo(video)}
            >
              {/* #t=0.1 faz o navegador mostrar um quadro em vez de tela vazia */}
              <video
                src={`${producaoService.urlVideo(projeto, video.principal.caminho)}#t=0.1`}
                preload="metadata"
                muted
                playsInline
              />
              <span className="miniatura-nome">{video.nome}</span>
              <span className="miniatura-dados">
                {emMb(video.principal.tamanho)} ·{' '}
                {new Date(video.principal.criadoEm).toLocaleDateString('pt-BR')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default PastaProducao
