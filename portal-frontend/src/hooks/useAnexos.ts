import { useState } from 'react'
import type { Anexo } from '../types'

// Imagens escolhidas no chat que ainda não foram enviadas
export function useAnexos() {
  const [anexos, setAnexos] = useState<Anexo[]>([])

  function adicionar(arquivos: Iterable<File>) {
    const novos = Array.from(arquivos)
      .filter((arquivo) => arquivo.type.startsWith('image/'))
      .map((arquivo) => ({ arquivo, url: URL.createObjectURL(arquivo) }))
    setAnexos((atuais) => [...atuais, ...novos])
  }

  function remover(anexo: Anexo) {
    URL.revokeObjectURL(anexo.url)
    setAnexos((atuais) => atuais.filter((atual) => atual !== anexo))
  }

  // Tira os que foram enviados sem revogar a URL: o balão da mensagem usa
  function retirar(enviados: Anexo[]) {
    setAnexos((atuais) => atuais.filter((atual) => !enviados.includes(atual)))
  }

  return { anexos, adicionar, remover, retirar }
}
