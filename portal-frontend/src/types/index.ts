import type { Node } from '@xyflow/react'

export type Papel = 'user' | 'assistant'
export type Modo = 'monitor' | 'forja' | 'portal'
export type Pagina = 'chat' | 'servidores' | 'mapa' | 'apps'

export interface Mensagem {
  papel: Papel
  texto: string
  ferramentas: string[]
}

// Conversa salva, como aparece no histórico
export interface Sessao {
  id: string
  titulo: string
  atualizadaEm: string
}

export type MensagemSalva = Pick<Mensagem, 'papel' | 'texto'>

export interface PerguntaRequest {
  mensagem: string
  sessaoId: string | null
  modo: Modo
}

export interface BlocoConteudo {
  type: string
  text?: string
  name?: string
}

// Eventos do stream-json do Claude Code
export interface ChatEvent {
  type: string
  subtype?: string
  session_id?: string
  message?: { content: BlocoConteudo[] }
  is_error?: boolean
  result?: string
  permission_denials?: { tool_name: string }[]
}

// Resposta de /api/v1/query (consulta instantânea): o valor vem como texto
export interface RespostaPrometheus {
  data: {
    result: { metric: Record<string, string>; value: [number, string] }[]
  }
}

// null = sem dados para essa métrica
export interface Servidor {
  host: string
  online: boolean
  cpu: number | null
  memoria: number | null
  disco: number | null
  uptime: number | null
}

export interface Container {
  host: string
  stack: string
  servico: string
  nome: string
  imagem: string
  dependencias: string[]
  online: boolean
  segundosSemSinal: number
  cpu: number | null
  memoriaMb: number | null
}

// Uma stack criada pela Forja, com o uso somado dos containers
export interface App {
  nome: string
  online: boolean
  containers: number
  cpu: number | null
  memoriaMb: number | null
}

// Grupos do mapa: servidor (com os dados dele) ou stack (só o título)
export type NoGrupoMapa = Node<{ titulo: string; servidor?: Servidor }, 'grupo'>
export type NoContainerMapa = Node<Container & Record<string, unknown>, 'container'>
export type NoMapa = NoGrupoMapa | NoContainerMapa
