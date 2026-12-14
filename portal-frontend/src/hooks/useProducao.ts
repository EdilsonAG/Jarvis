import { useEffect, useState } from 'react'
import { producaoService } from '../services/api.ts'
import type { PastaVideos, ProjetoAgrupado, VideoAgrupado, VideoProducao } from '../types'

const INTERVALO_MS = 30_000

// A ordem aqui é a ordem dos botões no modal; a original não tem final
const VERSOES = [
  { final: '', rotulo: 'Original' },
  { final: '_1080_leve', rotulo: '1080 leve' },
  { final: '_celular', rotulo: 'Celular' },
]

function separarVersao(caminho: string) {
  const semExtensao = caminho.replace(/\.[^./]+$/, '')
  const versao = VERSOES.find(({ final }) => final && semExtensao.endsWith(final)) ?? VERSOES[0]
  return { chave: semExtensao.slice(0, semExtensao.length - versao.final.length), versao }
}

function juntarVersoes(arquivos: VideoProducao[]): VideoAgrupado[] {
  const videos = new Map<string, VideoAgrupado>()

  for (const arquivo of arquivos) {
    const { chave, versao } = separarVersao(arquivo.caminho)
    let video = videos.get(chave)
    if (!video) {
      const nome = chave.slice(chave.lastIndexOf('/') + 1).replaceAll('_', ' ')
      video = { chave, nome, principal: arquivo, versoes: [] }
      videos.set(chave, video)
    }
    // A original vira a miniatura; sem ela, fica a primeira que apareceu
    if (versao.final === '') video.principal = arquivo
    video.versoes.push({ rotulo: versao.rotulo, arquivo })
  }

  const ordem = VERSOES.map((versao) => versao.rotulo)
  for (const video of videos.values()) {
    video.versoes.sort((a, b) => ordem.indexOf(a.rotulo) - ordem.indexOf(b.rotulo))
  }
  return [...videos.values()]
}

function maisRecente(pasta: PastaVideos) {
  const datas = pasta.videos.flatMap((video) =>
    video.versoes.map((versao) => Date.parse(versao.arquivo.criadoEm)),
  )
  return Math.max(...datas)
}

function agruparPorPasta(arquivos: VideoProducao[]): PastaVideos[] {
  const pastas = new Map<string, PastaVideos>()

  for (const video of juntarVersoes(arquivos)) {
    const pasta = video.chave.slice(0, Math.max(video.chave.lastIndexOf('/'), 0))
    if (!pastas.has(pasta)) {
      const titulo = pasta.replaceAll('_', ' ') || 'Sem pasta'
      pastas.set(pasta, { pasta, titulo, videos: [] })
    }
    pastas.get(pasta)!.videos.push(video)
  }

  return [...pastas.values()].sort((a, b) => maisRecente(b) - maisRecente(a))
}

export function useProducao() {
  const [projetos, setProjetos] = useState<ProjetoAgrupado[]>([])
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true

    async function atualizar() {
      try {
        const lista = await producaoService.listar()
        if (!ativo) return
        setProjetos(
          lista.map(({ videos, ...projeto }) => ({ ...projeto, pastas: agruparPorPasta(videos) })),
        )
        setAtualizadoEm(new Date())
        setErro(null)
      } catch (falha) {
        // Mantém os últimos dados na tela e só avisa que a atualização falhou
        if (ativo) setErro((falha as Error).message)
      }
    }

    atualizar()
    const intervalo = setInterval(atualizar, INTERVALO_MS)

    return () => {
      ativo = false
      clearInterval(intervalo)
    }
  }, [])

  return { projetos, atualizadoEm, erro }
}
