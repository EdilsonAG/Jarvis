import type { Node } from '@xyflow/react'

export type Papel = 'user' | 'assistant'
export type Modo = string
export type Pagina = 'chat' | 'servidores' | 'mapa' | 'apps' | 'producao'
export type Tema = 'claro' | 'escuro'

export interface VideoProducao {
  caminho: string
  nome: string
  tamanho: number // em bytes
  criadoEm: string
}

export type EtapaPedido = 'pedidos' | 'em_andamento' | 'concluidos'

export interface PedidoFila {
  arquivo: string
  etapa: EtapaPedido
  atualizadoEm: string
}

export interface ProjetoProducao {
  nome: string
  videos: VideoProducao[]
  fila: PedidoFila[]
}

// Um vídeo na tela, juntando os arquivos das versões dele
export interface VideoAgrupado {
  chave: string // caminho sem extensão e sem o final da versão
  nome: string
  principal: VideoProducao
  versoes: { rotulo: string; arquivo: VideoProducao }[]
}

export interface PastaVideos {
  pasta: string
  titulo: string
  videos: VideoAgrupado[]
}

export type ProjetoAgrupado = Omit<ProjetoProducao, 'videos'> & { pastas: PastaVideos[] }

// O que o App pode pedir ao Chat
export interface ControleChat {
  abrirModo: (modo: Modo) => void
}

export interface Mensagem {
  papel: Papel
  texto: string
  ferramentas: string[]
  imagens?: string[] // URLs locais das imagens enviadas
}

// Imagem escolhida no chat, antes de subir
export interface Anexo {
  arquivo: File
  url: string // URL local, para a miniatura
}

export interface RespostaAnexo {
  caminho: string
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
