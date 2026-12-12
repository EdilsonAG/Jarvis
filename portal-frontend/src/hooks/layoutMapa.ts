import type { XYPosition } from '@xyflow/react'
import type { Container, NoMapa, Servidor } from '../types'

// Medidas do layout, em pixels
const LARGURA_CONTAINER = 190
const ALTURA_CONTAINER = 90
const ESPACO = 40
const ESPACO_COLUNA = 70 // sobra lugar para as setas
const TOPO_STACK = 50
const TOPO_SERVIDOR = 70
const LARGURA_MINIMA_SERVIDOR = 360

interface Retangulo {
  id: string
  position: XYPosition
  width?: number
  height?: number
}

export function idContainer(host: string, stack: string, servico: string) {
  return `${host}/${stack}/${servico}`
}

// Coluna 0: ninguém depende dele. Cada dependência fica à direita de quem depende dela.
// Containers sem nenhuma ligação vão juntos para uma coluna própria, no fim.
function calcularColunas(containers: Container[]) {
  const dependentes = new Map(containers.map((c) => [c.servico, [] as string[]]))
  const ligados = new Set<string>()

  for (const { servico, dependencias } of containers) {
    for (const dependencia of dependencias) {
      if (dependencia === servico || !dependentes.has(dependencia)) continue
      dependentes.get(dependencia)!.push(servico)
      ligados.add(servico).add(dependencia)
    }
  }

  const colunas = new Map<string, number>()

  // O "caminho" evita repetição sem fim se houver dependência circular
  function coluna(servico: string, caminho: Set<string>): number {
    const pronta = colunas.get(servico)
    if (pronta !== undefined) return pronta

    caminho.add(servico)
    const anteriores = dependentes
      .get(servico)!
      .filter((outro) => !caminho.has(outro))
      .map((outro) => coluna(outro, caminho) + 1)
    caminho.delete(servico)

    const resultado = Math.max(0, ...anteriores)
    colunas.set(servico, resultado)
    return resultado
  }

  for (const servico of ligados) coluna(servico, new Set())

  const semLigacao = colunas.size ? Math.max(...colunas.values()) + 1 : 0
  for (const { servico } of containers) {
    if (!ligados.has(servico)) colunas.set(servico, semLigacao)
  }

  return colunas
}

function sobrepoe(a: Retangulo, b: Retangulo) {
  return (
    a.position.x < b.position.x + b.width! + ESPACO / 2 &&
    b.position.x < a.position.x + a.width! + ESPACO / 2 &&
    a.position.y < b.position.y + b.height! + ESPACO / 2 &&
    b.position.y < a.position.y + a.height! + ESPACO / 2
  )
}

// Aplica as posições arrastadas e afasta quem ficaria por cima de outro nó irmão.
// Os arrastados têm prioridade (o mais antigo primeiro); os demais desviam deles.
function posicionar(nos: NoMapa[], arrastados: Map<string, XYPosition>, eixo: 'x' | 'y') {
  const ordem = [...arrastados.keys()]
  const prioridade = (no: NoMapa) => (arrastados.has(no.id) ? ordem.indexOf(no.id) : ordem.length)
  const colocados: NoMapa[] = []

  for (const no of [...nos].sort((a, b) => prioridade(a) - prioridade(b))) {
    no.position = { ...(arrastados.get(no.id) ?? no.position) }

    let obstaculo
    while ((obstaculo = colocados.find((outro) => sobrepoe(no, outro)))) {
      const tamanho = eixo === 'x' ? obstaculo.width! : obstaculo.height!
      no.position[eixo] = obstaculo.position[eixo] + tamanho + ESPACO
    }
    colocados.push(no)
  }
}

// Tamanho que o grupo precisa ter para envolver todos os filhos
function envolver(filhos: NoMapa[]) {
  return {
    width: Math.max(0, ...filhos.map((no) => no.position.x + no.width!)) + ESPACO,
    height: Math.max(0, ...filhos.map((no) => no.position.y + no.height!)) + ESPACO,
  }
}

// Impede arrastar um filho para cima do nome do grupo ou para fora pela esquerda.
// Para a direita e para baixo é livre: o grupo cresce junto.
function limites(topo: number): [[number, number], [number, number]] {
  return [
    [ESPACO, topo],
    [Infinity, Infinity],
  ]
}

function montarStack(host: string, stack: string, containers: Container[], arrastados: Map<string, XYPosition>) {
  const id = `${host}/${stack}`
  const colunas = calcularColunas(containers)
  const linhas = new Map<number, number>()

  const filhos: NoMapa[] = [...containers]
    .sort((a, b) => a.servico.localeCompare(b.servico))
    .map((container) => {
      const coluna = colunas.get(container.servico)!
      const linha = linhas.get(coluna) ?? 0
      linhas.set(coluna, linha + 1)

      return {
        id: idContainer(host, stack, container.servico),
        type: 'container',
        parentId: id,
        extent: limites(TOPO_STACK),
        position: {
          x: ESPACO + coluna * (LARGURA_CONTAINER + ESPACO_COLUNA),
          y: TOPO_STACK + linha * (ALTURA_CONTAINER + ESPACO),
        },
        width: LARGURA_CONTAINER,
        height: ALTURA_CONTAINER,
        data: { ...container },
      }
    })

  posicionar(filhos, arrastados, 'y')

  const grupo: NoMapa = {
    id,
    type: 'grupo',
    parentId: host,
    extent: limites(TOPO_SERVIDOR),
    position: { x: 0, y: TOPO_SERVIDOR },
    ...envolver(filhos),
    data: { titulo: stack || 'sem stack' },
  }

  return { grupo, filhos }
}

// Servidores lado a lado, stacks lado a lado dentro deles e containers em colunas por dependência.
// O React Flow exige que o grupo venha antes dos filhos na lista.
export function montarNos(
  servidores: Servidor[],
  containers: Container[],
  arrastados: Map<string, XYPosition>,
) {
  let xServidor = 0

  const montados = servidores.map((servidor) => {
    const doServidor = containers.filter((c) => c.host === servidor.host)
    const nomes = [...new Set(doServidor.map((c) => c.stack))].sort()
    let xStack = ESPACO

    const stacks = nomes.map((nome) => {
      const daStack = doServidor.filter((c) => c.stack === nome)
      const stack = montarStack(servidor.host, nome, daStack, arrastados)
      stack.grupo.position.x = xStack
      xStack += stack.grupo.width! + ESPACO
      return stack
    })

    const grupos = stacks.map((stack) => stack.grupo)
    posicionar(grupos, arrastados, 'x')
    const tamanho = envolver(grupos)

    const no: NoMapa = {
      id: servidor.host,
      type: 'grupo',
      position: { x: xServidor, y: 0 },
      width: Math.max(tamanho.width, LARGURA_MINIMA_SERVIDOR),
      height: Math.max(tamanho.height, TOPO_SERVIDOR + ESPACO),
      data: { titulo: servidor.host, servidor },
    }
    xServidor += no.width! + ESPACO

    return { no, filhos: stacks.flatMap((stack) => [stack.grupo, ...stack.filhos]) }
  })

  posicionar(
    montados.map((servidor) => servidor.no),
    arrastados,
    'x',
  )

  return montados.flatMap((servidor) => [servidor.no, ...servidor.filhos])
}
