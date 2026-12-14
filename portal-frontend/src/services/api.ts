import type {
  ChatEvent,
  MensagemSalva,
  Modo,
  PerguntaRequest,
  ProjetoProducao,
  RespostaAnexo,
  RespostaPrometheus,
  Sessao,
} from '../types'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  })
  if (!res.ok) throw new Error(`Erro ${res.status}`)

  const texto = await res.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

async function stream(
  path: string,
  body: unknown,
  onEvent: (evento: ChatEvent) => void,
  signal?: AbortSignal,
) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) throw new Error(`Erro ${res.status}`)

  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    // Um pedaço da rede pode cortar um evento no meio: o último trecho
    // (ainda incompleto) fica no buffer até chegar o resto.
    buffer += decoder.decode(value, { stream: true })
    const eventos = buffer.split('\n\n')
    buffer = eventos.pop()!

    for (const evento of eventos) {
      const dados = evento
        .split('\n')
        .filter((linha) => linha.startsWith('data:'))
        .map((linha) => linha.slice('data:'.length))
        .join('\n')
      if (dados) onEvent(JSON.parse(dados))
    }
  }
}

// Endereços de um app: ele rodando e o código dele no VS Code
export function urlApp(nome: string) {
  return `http://${nome}.jarvis.localhost`
}

export function urlCodigo(nome: string) {
  return `http://code.jarvis.localhost/?folder=/home/coder/jarvis/apps/${nome}`
}

// Imagens e vídeos da pasta do modo, citados nas respostas
export const arquivoService = {
  url(modo: Modo, caminho: string) {
    const base = `${BASE_URL}/api/arquivos?modo=${encodeURIComponent(modo)}`
    return `${base}&caminho=${encodeURIComponent(caminho)}`
  },
}

export const prometheusService = {
  consultar(promql: string) {
    return request<RespostaPrometheus>(`/prometheus/api/v1/query?query=${encodeURIComponent(promql)}`)
  },
}

export const producaoService = {
  listar() {
    return request<ProjetoProducao[]>('/api/producao')
  },
  urlVideo(projeto: string, caminho: string) {
    const base = `${BASE_URL}/api/producao/${encodeURIComponent(projeto)}`
    return `${base}/video?caminho=${encodeURIComponent(caminho)}`
  },
}

export const modoService = {
  listar() {
    return request<Modo[]>('/api/modos')
  },
}

export const sessaoService = {
  listar(modo: Modo) {
    return request<Sessao[]>(`/api/sessoes?modo=${encodeURIComponent(modo)}`)
  },
  mensagens(id: string, modo: Modo) {
    const caminho = `/api/sessoes/${encodeURIComponent(id)}?modo=${encodeURIComponent(modo)}`
    return request<MensagemSalva[]>(caminho)
  },
}

export const anexoService = {
  // Não usa request(): no multipart o navegador é quem define o Content-Type
  async enviar(arquivo: File, modo: Modo, signal?: AbortSignal) {
    const corpo = new FormData()
    corpo.append('arquivo', arquivo)

    const res = await fetch(`${BASE_URL}/api/anexos?modo=${encodeURIComponent(modo)}`, {
      method: 'POST',
      credentials: 'include',
      body: corpo,
      signal,
    })
    if (!res.ok) {
      const erro = await res.json().catch(() => null)
      throw new Error(erro?.erro ?? erro?.message ?? `Erro ${res.status}`)
    }
    return (await res.json()) as RespostaAnexo
  },
}

export const chatService = {
  enviar(body: PerguntaRequest, onEvent: (evento: ChatEvent) => void, signal?: AbortSignal) {
    return stream('/api/chat', body, onEvent, signal)
  },
}
