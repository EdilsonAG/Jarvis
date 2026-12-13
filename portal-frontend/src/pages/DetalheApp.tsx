import { useState } from 'react'
import DadosApp from '../components/DadosApp.tsx'
import { useEspacoDetalhe } from '../hooks/useEspacoDetalhe.ts'
import { urlApp, urlCodigo } from '../services/api.ts'
import type { App } from '../types'
import './DetalheApp.css'

type Aba = 'visao' | 'codigo' | 'app'

const ABAS: { id: Aba; titulo: string }[] = [
  { id: 'visao', titulo: 'Visão geral' },
  { id: 'codigo', titulo: 'Código' },
  { id: 'app', titulo: 'App' },
]

interface Props {
  nome: string
  // Sem valor quando o app some da lista (parado há mais de 1h)
  app?: App
  aoVoltar: () => void
}

function DetalheApp({ nome, app, aoVoltar }: Props) {
  const [aba, setAba] = useState<Aba>('visao')
  // Abas já visitadas: o iframe delas continua na tela, só escondido
  const [abertas, setAbertas] = useState<Aba[]>(['visao'])

  const {
    areaRef,
    recolhido,
    alternarRecolhido,
    arrastando,
    setArrastando,
    arrastarDivisoria,
    telaCheia,
    entrarTelaCheia,
    sairTelaCheia,
  } = useEspacoDetalhe()

  const quadros = [
    { id: 'codigo' as const, titulo: `Código de ${nome}`, url: urlCodigo(nome) },
    { id: 'app' as const, titulo: `App ${nome}`, url: urlApp(nome) },
  ]
  const quadroAtual = quadros.find((quadro) => quadro.id === aba)

  function abrirAba(nova: Aba) {
    setAba(nova)
    if (!abertas.includes(nova)) setAbertas([...abertas, nova])
  }

  return (
    <main
      ref={areaRef}
      className={`detalhe-app${recolhido ? ' recolhido' : ''}${arrastando ? ' arrastando' : ''}`}
    >
      {/* Só escondemos a barra: os iframes abaixo não podem ser recriados */}
      <div className="detalhe-app-barra" hidden={telaCheia}>
        <header className="detalhe-app-topo">
          <button className="secundario" onClick={aoVoltar}>
            Voltar
          </button>
          <h1>{nome}</h1>
          {app && (
            <span className={app.online ? 'status online' : 'status offline'}>
              {app.online ? 'online' : 'offline'}
            </span>
          )}
          <button className="secundario detalhe-app-recolher" onClick={alternarRecolhido}>
            {recolhido ? 'Expandir' : 'Recolher'}
          </button>
        </header>

        <div className="detalhe-app-abas" role="tablist">
          {ABAS.map(({ id, titulo }) => (
            <button key={id} role="tab" aria-selected={aba === id} onClick={() => abrirAba(id)}>
              {titulo}
            </button>
          ))}
          {quadroAtual && (
            <div className="detalhe-app-acoes">
              <button className="secundario" onClick={entrarTelaCheia}>
                Tela cheia
              </button>
              <button
                className="secundario"
                onClick={() => window.open(quadroAtual.url, '_blank', 'noopener,noreferrer')}
              >
                Abrir em nova aba
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mesmo visual da divisória da barra lateral */}
      <div
        className="barra-lateral-divisoria"
        hidden={telaCheia}
        title="Arraste para recolher ou expandir"
        onPointerDown={(e) => {
          e.preventDefault() // não seleciona texto durante o arraste
          e.currentTarget.setPointerCapture(e.pointerId)
          setArrastando(true)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) arrastarDivisoria(e.clientY)
        }}
        onLostPointerCapture={() => setArrastando(false)}
      />

      {telaCheia && (
        <button className="secundario detalhe-app-sair" onClick={sairTelaCheia}>
          Sair da tela cheia (Esc)
        </button>
      )}

      {aba === 'visao' && (
        <div className="detalhe-app-visao">
          {app ? <DadosApp app={app} /> : <p>Sem dados deste app no momento.</p>}
        </div>
      )}

      {quadros.map(
        (quadro) =>
          abertas.includes(quadro.id) && (
            <iframe
              key={quadro.id}
              title={quadro.titulo}
              src={quadro.url}
              hidden={aba !== quadro.id}
              allow="clipboard-read; clipboard-write"
            />
          ),
      )}
    </main>
  )
}

export default DetalheApp
