import { useEffect, useState } from 'react'
import { modoService } from '../services/api.ts'
import type { Modo } from '../types'

export function useModos() {
  // Enquanto a lista não chega (ou se a busca falhar), o chat segue no modo padrão
  const [modos, setModos] = useState<Modo[]>(['monitor'])

  useEffect(() => {
    let ativo = true
    modoService
      .listar()
      .then((lista) => {
        if (ativo) setModos(lista)
      })
      .catch((erro) => console.error('Não foi possível buscar os modos', erro))
    return () => {
      ativo = false
    }
  }, [])

  return modos
}
