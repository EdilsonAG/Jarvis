import { useEffect, useRef, useState } from 'react'

const CHAVE_RECOLHIDO = 'jarvis.detalheRecolhido'
// Acima desta altura (em px, do topo da tela) a divisória recolhe o cabeçalho
const LIMITE_RECOLHER = 64

// Controles para dar mais espaço ao iframe na tela de detalhe do app
export function useEspacoDetalhe() {
  const [recolhido, setRecolhido] = useState(
    () => localStorage.getItem(CHAVE_RECOLHIDO) === 'sim',
  )
  const [telaCheia, setTelaCheia] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const areaRef = useRef<HTMLElement>(null)

  useEffect(() => {
    // O Esc sai da tela cheia direto pelo navegador: só acompanhamos a mudança
    function aoMudar() {
      setTelaCheia(document.fullscreenElement !== null)
    }

    document.addEventListener('fullscreenchange', aoMudar)
    return () => document.removeEventListener('fullscreenchange', aoMudar)
  }, [])

  function guardarRecolhido(novo: boolean) {
    localStorage.setItem(CHAVE_RECOLHIDO, novo ? 'sim' : 'nao')
    setRecolhido(novo)
  }

  function alternarRecolhido() {
    guardarRecolhido(!recolhido)
  }

  // A divisória só tem duas posições: cabeçalho completo ou barra fina
  function arrastarDivisoria(ponteiroY: number) {
    if (!areaRef.current) return
    guardarRecolhido(ponteiroY - areaRef.current.getBoundingClientRect().top < LIMITE_RECOLHER)
  }

  function entrarTelaCheia() {
    areaRef.current?.requestFullscreen()
  }

  function sairTelaCheia() {
    document.exitFullscreen()
  }

  return {
    areaRef,
    recolhido,
    alternarRecolhido,
    arrastando,
    setArrastando,
    arrastarDivisoria,
    telaCheia,
    entrarTelaCheia,
    sairTelaCheia,
  }
}
