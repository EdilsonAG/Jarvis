import { useState } from 'react'
import { arquivoService } from '../services/api.ts'
import type { Modo } from '../types'
import VisualizadorImagem from './VisualizadorImagem.tsx'

interface Props {
  href: string
  modo: Modo
}

// O markdown entrega o href codificado (espaço vira %20)
function decodificar(href: string) {
  try {
    return decodeURI(href)
  } catch {
    // "%" que não é uma codificação válida: usa como veio
    return href
  }
}

// Um link do assistente que aponta para um arquivo da pasta do modo.
// Só usa <span> porque o link fica dentro de um parágrafo.
function ArquivoLocal({ href, modo }: Props) {
  const [aberto, setAberto] = useState(false)
  // Guarda qual URL falhou, para o erro não passar para outra imagem
  const [urlComErro, setUrlComErro] = useState('')

  const caminho = decodificar(href)
  const nome = caminho.split(/[/\\]/).pop() ?? caminho
  const url = arquivoService.url(modo, caminho)

  if (/\.(mp4|webm)$/i.test(caminho)) {
    return <video className="arquivo-video" src={url} controls preload="metadata" />
  }

  if (!/\.(png|jpe?g|webp|gif)$/i.test(caminho)) return <span>{nome}</span>

  if (urlComErro === url) {
    return <span className="arquivo-erro">{nome}: arquivo não encontrado</span>
  }

  return (
    <span className="arquivo-imagem">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault() // a imagem pode estar dentro de outro link
          setAberto(true)
        }}
      >
        <img src={url} alt={nome} loading="lazy" onError={() => setUrlComErro(url)} />
      </button>
      <span>{nome}</span>
      {aberto && <VisualizadorImagem url={url} nome={nome} aoFechar={() => setAberto(false)} />}
    </span>
  )
}

export default ArquivoLocal
