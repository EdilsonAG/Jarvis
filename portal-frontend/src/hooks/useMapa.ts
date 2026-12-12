import { useCallback, useEffect, useRef, useState } from 'react'
import { MarkerType, useEdgesState, useNodesState } from '@xyflow/react'
import type { Edge, NodeChangeset } from '@xyflow/react'
import { prometheusService } from '../services/api.ts'
import type { Container, NoMapa, Servidor } from '../types'

const INTERVALO_MS = 15_000
const LIMITE_ONLINE_S = 60

// Medidas do layout inicial, em pixels
const COLUNAS = 3
const LARGURA_CONTAINER = 190
const ALTURA_CONTAINER = 90
const ESPACO = 40
const TOPO_STACK = 40
const TOPO_SERVIDOR = 60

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

function idContainer(host: string, stack: string, servico: string) {
  return `${host}/${stack}/${servico}`
}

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

// Servidores lado a lado, stacks lado a lado dentro deles e containers em grade.
// O React Flow exige que o grupo venha antes dos filhos na lista.
function montarNos(servidores: Servidor[], containers: Container[]) {
  const nos: NoMapa[] = []
  let xServidor = 0

  for (const servidor of servidores) {
    const doServidor = containers.filter((c) => c.host === servidor.host)
    const stacks = [...new Set(doServidor.map((c) => c.stack))].sort()
    const filhos: NoMapa[] = []
    let xStack = ESPACO
    let alturaMaior = 0

    for (const stack of stacks) {
      const daStack = doServidor
        .filter((c) => c.stack === stack)
        .sort((a, b) => a.servico.localeCompare(b.servico))
      const colunas = Math.min(COLUNAS, daStack.length)
      const linhas = Math.ceil(daStack.length / COLUNAS)
      const largura = colunas * (LARGURA_CONTAINER + ESPACO) + ESPACO
      const altura = TOPO_STACK + linhas * (ALTURA_CONTAINER + ESPACO)
      const idStack = `${servidor.host}/${stack}`

      filhos.push({
        id: idStack,
        type: 'grupo',
        parentId: servidor.host,
        extent: 'parent',
        position: { x: xStack, y: TOPO_SERVIDOR },
        width: largura,
        height: altura,
        data: { titulo: stack || 'sem stack' },
      })

      daStack.forEach((container, i) => {
        filhos.push({
          id: idContainer(container.host, container.stack, container.servico),
          type: 'container',
          parentId: idStack,
          extent: 'parent',
          position: {
            x: ESPACO + (i % COLUNAS) * (LARGURA_CONTAINER + ESPACO),
            y: TOPO_STACK + Math.floor(i / COLUNAS) * (ALTURA_CONTAINER + ESPACO),
          },
          width: LARGURA_CONTAINER,
          height: ALTURA_CONTAINER,
          data: { ...container },
        })
      })

      xStack += largura + ESPACO
      alturaMaior = Math.max(alturaMaior, altura)
    }

    const largura = Math.max(xStack, 360)
    nos.push({
      id: servidor.host,
      type: 'grupo',
      position: { x: xServidor, y: 0 },
      width: largura,
      height: TOPO_SERVIDOR + alturaMaior + ESPACO,
      data: { titulo: servidor.host, servidor },
    })
    nos.push(...filhos)
    xServidor += largura + ESPACO
  }

  return nos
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

export function useMapa() {
  const [nos, setNos, aplicarMudancas] = useNodesState<NoMapa>([])
  const [ligacoes, setLigacoes] = useEdgesState<Edge>([])
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const arrastados = useRef(new Set<string>())

  const aoMudarNos = useCallback(
    (mudancas: NodeChangeset<NoMapa>) => {
      for (const mudanca of mudancas.getByType('position')) {
        if (mudanca.dragging) arrastados.current.add(mudanca.id)
      }
      aplicarMudancas(mudancas)
    },
    [aplicarMudancas],
  )

  useEffect(() => {
    let ativo = true

    async function atualizar() {
      try {
        const { servidores, containers } = await buscarDados()
        if (!ativo) return

        setNos((antigos) => {
          const porId = new Map(antigos.map((no) => [no.id, no]))
          return montarNos(servidores, containers).map((novo) => {
            const antigo = porId.get(novo.id)
            if (!antigo) return novo
            // Só os nós arrastados mantêm a posição; os outros seguem o layout
            const position = arrastados.current.has(novo.id) ? antigo.position : novo.position
            return { ...antigo, ...novo, position } as NoMapa
          })
        })
        setLigacoes(montarLigacoes(containers))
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
  }, [setNos, setLigacoes])

  return { nos, ligacoes, aoMudarNos, atualizadoEm, erro }
}
