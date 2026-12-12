import { useEffect, useState } from 'react'
import { prometheusService } from '../services/api.ts'
import type { Servidor } from '../types'

const INTERVALO_MS = 15_000

const CONSULTAS = {
  status: 'up{job="node"}',
  cpu: '100 * (1 - avg by (host) (rate(node_cpu_seconds_total{mode="idle"}[2m])))',
  memoria: '100 * (1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)',
  disco: '100 * (1 - node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"})',
  uptime: 'node_time_seconds - node_boot_time_seconds',
}

async function consultarPorHost(promql: string) {
  const resposta = await prometheusService.consultar(promql)
  return new Map(resposta.data.result.map((serie) => [serie.metric.host, Number(serie.value[1])]))
}

async function buscarServidores(): Promise<Servidor[]> {
  const [status, cpu, memoria, disco, uptime] = await Promise.all([
    consultarPorHost(CONSULTAS.status),
    consultarPorHost(CONSULTAS.cpu),
    consultarPorHost(CONSULTAS.memoria),
    consultarPorHost(CONSULTAS.disco),
    consultarPorHost(CONSULTAS.uptime),
  ])

  return [...status.keys()].sort().map((host) => {
    const online = status.get(host) === 1
    // Offline não mostra valores antigos (o rate da CPU ainda responderia por um tempo)
    const valor = (metrica: Map<string, number>) => (online ? (metrica.get(host) ?? null) : null)

    return {
      host,
      online,
      cpu: valor(cpu),
      memoria: valor(memoria),
      disco: valor(disco),
      uptime: valor(uptime),
    }
  })
}

export function useServidores() {
  const [servidores, setServidores] = useState<Servidor[]>([])
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true

    async function atualizar() {
      try {
        const lista = await buscarServidores()
        if (!ativo) return
        setServidores(lista)
        setAtualizadoEm(new Date())
        setErro(null)
      } catch (falha) {
        // Mantém os últimos dados na tela e só avisa que a atualização falhou
        if (ativo) setErro((falha as Error).message)
      }
    }

    atualizar()
    const intervalo = setInterval(atualizar, INTERVALO_MS)

    return () => {
      ativo = false
      clearInterval(intervalo)
    }
  }, [])

  return { servidores, atualizadoEm, erro }
}
