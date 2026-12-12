import type { Servidor } from '../types'
import BarraUso from './BarraUso.tsx'

function formatarUptime(segundos: number) {
  const dias = Math.floor(segundos / 86400)
  const horas = Math.floor((segundos % 86400) / 3600)
  const minutos = Math.floor((segundos % 3600) / 60)
  return `${dias}d ${horas}h ${minutos}min`
}

function CardServidor({ servidor }: { servidor: Servidor }) {
  return (
    <article className="card-servidor">
      <header>
        <h2>{servidor.host}</h2>
        <span className={servidor.online ? 'status online' : 'status offline'}>
          {servidor.online ? 'online' : 'offline'}
        </span>
      </header>
      <BarraUso nome="CPU" valor={servidor.cpu} />
      <BarraUso nome="Memória" valor={servidor.memoria} />
      <BarraUso nome="Disco /" valor={servidor.disco} />
      <p className="uptime">
        <span>Uptime</span>
        <span>{servidor.uptime === null ? 'sem dados' : formatarUptime(servidor.uptime)}</span>
      </p>
    </article>
  )
}

export default CardServidor
