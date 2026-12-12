import { useEffect, useState } from 'react'
import { prometheusService } from '../services/api.ts'
import type { App } from '../types'

const INTERVALO_MS = 15_000
const LIMITE_ONLINE_S = 60

const STACK = 'container_label_com_docker_compose_project'
// Só as stacks de apps: fica de fora a "infra" e o que não é do compose
const FILTRO = `{name!="", ${STACK}!~"|infra"}`

// O max junta séries repetidas do mesmo container
const CONSULTAS = {
  // last_over_time mantém na lista (como offline) um container parado há até 1h
  semSinal: `time() - max by (host, ${STACK}, name) (last_over_time(container_last_seen${FILTRO}[1h]))`,
  cpu: `max by (host, name) (rate(container_cpu_usage_seconds_total${FILTRO}[1m])) * 100`,
  memoria: `max by (host, name) (container_memory_usage_bytes${FILTRO})`,
}

async function consultar(promql: string) {
  const resposta = await prometheusService.consultar(promql)
  return resposta.data.result.map((serie) => ({
    labels: serie.metric,
    valor: Number(serie.value[1]),
  }))
}

type Series = Awaited<ReturnType<typeof consultar>>

function idContainer({ labels }: Series[number]) {
  return `${labels.host}/${labels.name}`
}

function porContainer(series: Series) {
  return new Map(series.map((serie) => [idContainer(serie), serie.valor]))
}

// null = nenhum container com dados
function somar(valores: (number | undefined)[]) {
  const comDados = valores.filter((valor) => valor !== undefined)
  return comDados.length ? comDados.reduce((total, valor) => total + valor, 0) : null
}

async function buscarApps(): Promise<App[]> {
  const [semSinal, cpu, memoria] = await Promise.all([
    consultar(CONSULTAS.semSinal),
    consultar(CONSULTAS.cpu).then(porContainer),
    consultar(CONSULTAS.memoria).then(porContainer),
  ])

  const nomes = [...new Set(semSinal.map((serie) => serie.labels[STACK]))].sort()

  return nomes.map((nome) => {
    const containers = semSinal.filter((serie) => serie.labels[STACK] === nome)
    // Containers parados não entram na soma, para não contar valores antigos
    const online = containers.filter((serie) => serie.valor < LIMITE_ONLINE_S).map(idContainer)
    const bytes = somar(online.map((id) => memoria.get(id)))

    return {
      nome,
      online: online.length === containers.length,
      containers: containers.length,
      cpu: somar(online.map((id) => cpu.get(id))),
      memoriaMb: bytes === null ? null : bytes / 1024 / 1024,
    }
  })
}

export function useApps() {
  const [apps, setApps] = useState<App[]>([])
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true

    async function atualizar() {
      try {
        const lista = await buscarApps()
        if (!ativo) return
        setApps(lista)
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

  return { apps, atualizadoEm, erro }
}
