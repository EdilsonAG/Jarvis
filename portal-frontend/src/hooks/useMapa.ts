import { useCallback, useEffect, useRef, useState } from 'react'
import { MarkerType, useEdgesState, useNodesState } from '@xyflow/react'
import type { Edge, NodeChangeset, XYPosition } from '@xyflow/react'
import { prometheusService } from '../services/api.ts'
import { idContainer, montarNos } from './layoutMapa.ts'
import type { Container, NoMapa, Servidor } from '../types'

const INTERVALO_MS = 15_000
const LIMITE_ONLINE_S = 60

const STACK = 'container_label_com_docker_compose_project'
const SERVICO = 'container_label_com_docker_compose_service'
const POR_SERVICO = `host, ${STACK}, ${SERVICO}`
const FILTRO = `{name!="", ${SERVICO}!=""}`

// O max por "name" junta séries repetidas do mesmo container; o sum soma as réplicas
function somarPorServico(expressao: string) {
  return `sum by (${POR_SERVICO}) (max by (${POR_SERVICO}, name) (${expressao}))`
}

const CONSULTAS = {
  // last_over_time mantém no mapa (como offline) um container parado há até 1h
  semSinal: `time() - max by (${POR_SERVICO}, name, image, container_label_jarvis_depende) (last_over_time(container_last_seen${FILTRO}[1h]))`,
  cpu: somarPorServico(`rate(container_cpu_usage_seconds_total${FILTRO}[1m]) * 100`),
  memoria: somarPorServico(`container_memory_usage_bytes${FILTRO}`),
  statusServidor: 'up{job="node"}',
  cpuServidor: '100 * (1 - avg by (host) (rate(node_cpu_seconds_total{mode="idle"}[2m])))',
  memoriaServidor: '100 * (1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)',
}

async function consultar(promql: string) {
  const resposta = await prometheusService.consultar(promql)
  return resposta.data.result.map((serie) => ({
    labels: serie.metric,
    valor: Number(serie.value[1]),
  }))
}

type Series = Awaited<ReturnType<typeof consultar>>

function idDaSerie({ labels }: Series[number]) {
  return idContainer(labels.host, labels[STACK], labels[SERVICO])
}

function porContainer(series: Series) {
  return new Map(series.map((serie) => [idDaSerie(serie), serie.valor]))
}

function porHost(series: Series) {
  return new Map(series.map((serie) => [serie.labels.host, serie.valor]))
}

async function buscarDados() {
  const [semSinal, cpu, memoria, status, cpuServidor, memoriaServidor] = await Promise.all([
    consultar(CONSULTAS.semSinal),
    consultar(CONSULTAS.cpu).then(porContainer),
    consultar(CONSULTAS.memoria).then(porContainer),
    consultar(CONSULTAS.statusServidor).then(porHost),
    consultar(CONSULTAS.cpuServidor).then(porHost),
    consultar(CONSULTAS.memoriaServidor).then(porHost),
  ])

  // Pode vir mais de uma série por serviço: a ordenação deixa a mais recente por último
  const maisRecentes = new Map(
    semSinal.sort((a, b) => b.valor - a.valor).map((serie) => [idDaSerie(serie), serie]),
  )

  const containers: Container[] = [...maisRecentes].map(([id, { labels, valor }]) => {
    const online = valor < LIMITE_ONLINE_S
    const bytes = memoria.get(id)

    return {
      host: labels.host,
      stack: labels[STACK],
      servico: labels[SERVICO],
      nome: labels.name,
      imagem: labels.image,
      dependencias: (labels.container_label_jarvis_depende ?? '')
        .split(',')
        .map((nome) => nome.trim())
        .filter(Boolean),
      online,
      segundosSemSinal: valor,
      // Offline não mostra valores antigos
      cpu: online ? (cpu.get(id) ?? null) : null,
      memoriaMb: online && bytes !== undefined ? bytes / 1024 / 1024 : null,
    }
  })

  const hosts = new Set([...status.keys(), ...containers.map((c) => c.host)])
  const servidores: Servidor[] = [...hosts].sort().map((host) => {
    const online = status.get(host) === 1
    return {
      host,
      online,
      cpu: online ? (cpuServidor.get(host) ?? null) : null,
      memoria: online ? (memoriaServidor.get(host) ?? null) : null,
      disco: null,
      uptime: null,
    }
  })

  return { servidores, containers }
}

function montarLigacoes(containers: Container[]) {
  const ids = new Set(containers.map((c) => idContainer(c.host, c.stack, c.servico)))

  return containers.flatMap((c) => {
    const origem = idContainer(c.host, c.stack, c.servico)
    return [...new Set(c.dependencias)]
      .map((servico) => idContainer(c.host, c.stack, servico))
      .filter((destino) => ids.has(destino))
      .map((destino) => ({
        id: `${origem}->${destino}`,
        source: origem,
        target: destino,
        markerEnd: { type: MarkerType.ArrowClosed },
      }))
  })
}

// Mantém o que o React Flow guarda em cada nó (seleção, medidas)
function juntar(antigos: NoMapa[], novos: NoMapa[]) {
  const porId = new Map(antigos.map((no) => [no.id, no]))
  return novos.map((novo) => ({ ...porId.get(novo.id), ...novo }) as NoMapa)
}

export function useMapa() {
  const [nos, setNos, aplicarMudancas] = useNodesState<NoMapa>([])
  const [ligacoes, setLigacoes] = useEdgesState<Edge>([])
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const dados = useRef<Awaited<ReturnType<typeof buscarDados>>>({ servidores: [], containers: [] })
  const arrastando = useRef(new Set<string>())
  // Posições escolhidas à mão; a ordem do Map é a ordem em que os nós foram soltos
  const arrastados = useRef(new Map<string, XYPosition>())

  const montar = useCallback(() => {
    const { servidores, containers } = dados.current
    setNos((antigos) => juntar(antigos, montarNos(servidores, containers, arrastados.current)))
  }, [setNos])

  const aoMudarNos = useCallback(
    (mudancas: NodeChangeset<NoMapa>) => {
      aplicarMudancas(mudancas)

      let soltou = false
      for (const { id, position, dragging } of mudancas.getByType('position')) {
        if (dragging) {
          arrastando.current.add(id)
        } else if (arrastando.current.delete(id) && position) {
          arrastados.current.delete(id)
          arrastados.current.set(id, position)
          soltou = true
        }
      }
      // Ao soltar, os grupos se ajustam e quem ficou por baixo se afasta
      if (soltou) montar()
    },
    [aplicarMudancas, montar],
  )

  useEffect(() => {
    let ativo = true

    async function atualizar() {
      try {
        const novos = await buscarDados()
        if (!ativo) return

        dados.current = novos
        // Não mexe nos nós no meio de um arraste; o layout é refeito ao soltar
        if (!arrastando.current.size) montar()
        setLigacoes(montarLigacoes(novos.containers))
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
  }, [montar, setLigacoes])

  return { nos, ligacoes, aoMudarNos, atualizadoEm, erro }
}
