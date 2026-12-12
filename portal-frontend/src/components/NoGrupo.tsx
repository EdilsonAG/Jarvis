import type { NodeProps } from '@xyflow/react'
import type { NoGrupoMapa } from '../types'

function porcentagem(valor: number | null) {
  return valor === null ? 'sem dados' : `${valor.toFixed(1)}%`
}

function NoGrupo({ data }: NodeProps<NoGrupoMapa>) {
  const { titulo, servidor } = data

  return (
    <div className={servidor ? 'no-grupo servidor' : 'no-grupo'}>
      <strong className={servidor && (servidor.online ? 'online' : 'offline')}>{titulo}</strong>
      {servidor && (
        <span>
          {servidor.online ? '' : 'offline · '}
          CPU {porcentagem(servidor.cpu)} · Memória {porcentagem(servidor.memoria)}
        </span>
      )}
    </div>
  )
}

export default NoGrupo
