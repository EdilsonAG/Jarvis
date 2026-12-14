import { useLayoutEffect, useState } from 'react'
import type { Tema } from '../types'

const CHAVE_TEMA = 'jarvis.tema'

// Sem escolha salva, segue o tema do sistema
function temaInicial(): Tema {
  const salvo = localStorage.getItem(CHAVE_TEMA)
  if (salvo === 'claro' || salvo === 'escuro') return salvo
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
}

export function useTema() {
  const [tema, setTema] = useState(temaInicial)

  // Antes da pintura, para a tela não piscar clara ao abrir no escuro
  useLayoutEffect(() => {
    document.documentElement.dataset.tema = tema
  }, [tema])

  function alternarTema() {
    const novo = tema === 'claro' ? 'escuro' : 'claro'
    localStorage.setItem(CHAVE_TEMA, novo)
    setTema(novo)
  }

  return { tema, alternarTema }
}
