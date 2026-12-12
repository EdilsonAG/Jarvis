import { useEffect, useState } from 'react'
import { sessaoService } from '../services/api.ts'
import type { Modo, Sessao } from '../types'

interface Lista {
  modo: Modo
  sessoes: Sessao[]
  erro: string | null
}

const CHAVE_ORDEM = 'jarvis.ordemHistorico'

export function useHistorico(modo: Modo, respondendo: boolean) {
  const [lista, setLista] = useState<Lista | null>(null)
  const [recentesPrimeiro, setRecentesPrimeiro] = useState(
    () => localStorage.getItem(CHAVE_ORDEM) === 'recentes',
  )

  function alternarOrdem() {
    localStorage.setItem(CHAVE_ORDEM, recentesPrimeiro ? 'antigas' : 'recentes')
    setRecentesPrimeiro(!recentesPrimeiro)
  }

  useEffect(() => {
    // Só busca depois que a resposta termina, quando a conversa já foi salva
    if (respondendo) return
    let ativo = true

    async function buscar() {
      try {
        const sessoes = await sessaoService.listar(modo)
        if (ativo) setLista({ modo, sessoes, erro: null })
      } catch (falha) {
        if (!ativo) return
        // Mantém a lista que já estava na tela, se for do mesmo modo
        setLista((anterior) => ({
          modo,
          sessoes: anterior?.modo === modo ? anterior.sessoes : [],
          erro: (falha as Error).message,
        }))
      }
    }

    buscar()

    return () => {
      ativo = false
    }
  }, [modo, respondendo])

  // Ao trocar de modo, a lista do modo anterior não pode aparecer
  const atual = lista?.modo === modo ? lista : null
  const sentido = recentesPrimeiro ? -1 : 1
  const sessoes = [...(atual?.sessoes ?? [])].sort(
    (a, b) => sentido * (Date.parse(a.atualizadaEm) - Date.parse(b.atualizadaEm)),
  )

  return { sessoes, erro: atual?.erro ?? null, buscando: !atual, recentesPrimeiro, alternarOrdem }
}
