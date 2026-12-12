import { useEffect, useState } from 'react'

const CHAVE = 'jarvis.larguraBarra'
const MINIMA = 200
const MAXIMA = 480
const PADRAO = 260

function limitar(largura: number) {
  return Math.min(MAXIMA, Math.max(MINIMA, largura))
}

export function useLarguraBarra() {
  const [largura, setLargura] = useState(() =>
    limitar(Number(localStorage.getItem(CHAVE)) || PADRAO),
  )

  useEffect(() => {
    // O CSS decide quando usar: no celular a barra vai para o topo e ignora a largura
    document.documentElement.style.setProperty('--largura-barra-escolhida', `${largura}px`)
    localStorage.setItem(CHAVE, String(largura))
  }, [largura])

  return (nova: number) => setLargura(limitar(nova))
}
