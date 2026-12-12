import { Handle, Position } from '@xyflow/react'
import type { NodeProps } from '@xyflow/react'
import type { Container, NoContainerMapa } from '../types'

function corBorda({ online, cpu }: Container) {
  if (!online || (cpu ?? 0) > 90) return 'critico'
  if ((cpu ?? 0) > 70) return 'alerta'
  return 'normal'
}

function NoContainer({ data }: NodeProps<NoContainerMapa>) {
  return (
    <div className={`no-container ${corBorda(data)}`}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <strong title={data.servico}>{data.servico}</strong>
      <span className="no-container-status">{data.online ? 'online' : 'offline'}</span>
      <span>CPU: {data.cpu === null ? 'sem dados' : `${data.cpu.toFixed(1)}%`}</span>
      <span>Mem: {data.memoriaMb === null ? 'sem dados' : `${data.memoriaMb.toFixed(0)} MB`}</span>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  )
}

export default NoContainer
