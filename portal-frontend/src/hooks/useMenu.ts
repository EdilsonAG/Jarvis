import { useEffect, useState } from 'react'

const CHAVE_ALTURA = 'jarvis.alturaMenu'
const CHAVE_RECOLHIDO = 'jarvis.menuRecolhido'
const ALTURA_MINIMA = 32 // um item do menu

export function useMenu() {
  // null = altura natural do menu, enquanto a divisória não for arrastada
  const [altura, setAltura] = useState(() => Number(localStorage.getItem(CHAVE_ALTURA)) || null)
  const [recolhido, setRecolhido] = useState(
    () => localStorage.getItem(CHAVE_RECOLHIDO) === 'sim',
  )

  useEffect(() => {
    if (altura === null) return
    // O CSS decide quando usar: recolhido ou no celular, a altura é ignorada
    document.documentElement.style.setProperty('--altura-menu', `${altura}px`)
    localStorage.setItem(CHAVE_ALTURA, String(altura))
  }, [altura])

  function redimensionar(nova: number) {
    setAltura(Math.max(ALTURA_MINIMA, Math.round(nova)))
  }

  function alternarRecolhido() {
    localStorage.setItem(CHAVE_RECOLHIDO, recolhido ? 'nao' : 'sim')
    setRecolhido(!recolhido)
  }

  return { redimensionar, recolhido, alternarRecolhido }
}
