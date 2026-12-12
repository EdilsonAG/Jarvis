export type Papel = 'user' | 'assistant'
export type Modo = 'monitor' | 'forja' | 'portal'

export interface Mensagem {
  papel: Papel
  texto: string
  ferramentas: string[]
}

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
