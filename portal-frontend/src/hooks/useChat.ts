import { useRef, useState } from 'react'
import { anexoService, chatService, sessaoService } from '../services/api.ts'
import type { Anexo, ChatEvent, Mensagem, Modo } from '../types'

export function useChat() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [carregando, setCarregando] = useState(false)
  const [modo, setModo] = useState<Modo>('monitor')
  const [abrindo, setAbrindo] = useState(false)
  // A ref é usada no envio; o estado serve para destacar a conversa no histórico
  const sessaoId = useRef<string | null>(null)
  const [sessaoAtiva, setSessaoAtiva] = useState<string | null>(null)
  const controle = useRef<AbortController | null>(null)

  function definirSessao(id: string | null) {
    sessaoId.current = id
    setSessaoAtiva(id)
  }

  function atualizarUltima(alterar: (ultima: Mensagem) => Mensagem) {
    setMensagens((atuais) => [...atuais.slice(0, -1), alterar(atuais[atuais.length - 1])])
  }

  function adicionarTexto(texto: string) {
    atualizarUltima((ultima) => ({
      ...ultima,
      texto: ultima.texto ? `${ultima.texto}\n\n${texto}` : texto,
    }))
  }

  function adicionarFerramenta(nome: string) {
    atualizarUltima((ultima) => ({ ...ultima, ferramentas: [...ultima.ferramentas, nome] }))
  }

  function tratarEvento(evento: ChatEvent) {
    if (evento.type === 'system' && evento.subtype === 'init') {
      definirSessao(evento.session_id ?? null)
    }

    if (evento.type === 'assistant') {
      for (const bloco of evento.message?.content ?? []) {
        if (bloco.type === 'text' && bloco.text) {
          adicionarTexto(bloco.text)
        }
        if (bloco.type === 'tool_use' && bloco.name && bloco.name !== 'ToolSearch') {
          adicionarFerramenta(bloco.name.replace(/^mcp__/, '').replace('__', ' → '))
        }
      }
    }

    if (evento.type === 'result') {
      if (evento.is_error) {
        adicionarTexto(`Erro: ${evento.result ?? evento.subtype}`)
      }
      // Ações que o settings.json bloqueou (útil na Forja)
      if (evento.permission_denials?.length) {
        const bloqueados = evento.permission_denials.map((p) => p.tool_name).join(', ')
        adicionarFerramenta(`⛔ bloqueado: ${bloqueados}`)
      }
    }
  }

  // Uma chamada por imagem; devolve o bloco de texto que vai no fim da mensagem
  async function subirImagens(anexos: Anexo[], signal: AbortSignal) {
    const linhas = ['Imagens anexadas (abra cada uma e analise):']
    for (const { arquivo } of anexos) {
      try {
        const { caminho } = await anexoService.enviar(arquivo, modo, signal)
        linhas.push(`- ${caminho}`)
      } catch (erro) {
        const motivo = (erro as Error).message
        throw new Error(`Não foi possível enviar ${arquivo.name}: ${motivo}`, { cause: erro })
      }
    }
    return linhas.join('\n')
  }

  // Devolve false se a mensagem não saiu, para o Composer manter o texto e as imagens
  async function enviar(pergunta: string, anexos: Anexo[]) {
    const atual = new AbortController()
    controle.current = atual
    setCarregando(true)
    let mensagem = pergunta

    if (anexos.length > 0) {
      try {
        const bloco = await subirImagens(anexos, atual.signal)
        mensagem = pergunta ? `${pergunta}\n\n${bloco}` : bloco
      } catch (erro) {
        if (!atual.signal.aborted) {
          const texto = (erro as Error).message
          setMensagens((atuais) => [...atuais, { papel: 'assistant', texto, ferramentas: [] }])
          setCarregando(false)
        }
        return false
      }
      // "Nova conversa" durante o upload: não envia
      if (atual.signal.aborted) return false
    }

    const imagens = anexos.map((anexo) => anexo.url)
    setMensagens((atuais) => [
      ...atuais,
      { papel: 'user', texto: pergunta, ferramentas: [], imagens },
      { papel: 'assistant', texto: '', ferramentas: [] },
    ])
    // Sem await: o Composer é liberado enquanto a resposta chega
    responder(mensagem, atual)
    return true
  }

  async function responder(mensagem: string, atual: AbortController) {
    try {
      await chatService.enviar(
        { mensagem, sessaoId: sessaoId.current, modo },
        tratarEvento,
        atual.signal,
      )
    } catch (erro) {
      // Cancelado por "Nova conversa": não há o que mostrar
      if (!atual.signal.aborted) adicionarTexto((erro as Error).message)
    } finally {
      if (controle.current === atual) setCarregando(false)
    }
  }

  function novaConversa() {
    // Interrompe a resposta em andamento para ela não cair na conversa nova
    controle.current?.abort()
    controle.current = null
    definirSessao(null)
    setMensagens([])
    setCarregando(false)
    setAbrindo(false)
  }

  async function carregarConversa(id: string) {
    novaConversa()
    const atual = new AbortController()
    controle.current = atual
    definirSessao(id)
    setAbrindo(true)

    try {
      const salvas = await sessaoService.mensagens(id, modo)
      // Outra conversa foi escolhida enquanto esta carregava
      if (controle.current !== atual) return
      setMensagens(salvas.map((mensagem) => ({ ...mensagem, ferramentas: [] })))
    } catch (erro) {
      if (controle.current !== atual) return
      definirSessao(null)
      const texto = `Não foi possível abrir a conversa: ${(erro as Error).message}`
      setMensagens([{ papel: 'assistant', texto, ferramentas: [] }])
    }
    setAbrindo(false)
  }

  // Sessões ficam salvas por pasta: trocar de modo exige conversa nova
  function trocarModo(novo: Modo) {
    setModo(novo)
    novaConversa()
  }

  return {
    mensagens,
    carregando,
    enviar,
    novaConversa,
    modo,
    trocarModo,
    sessaoAtiva,
    abrindo,
    carregarConversa,
  }
}