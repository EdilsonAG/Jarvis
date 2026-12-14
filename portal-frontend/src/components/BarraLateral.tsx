import { useRef } from 'react'
import { useLarguraBarra } from '../hooks/useLarguraBarra.ts'
import { useMenu } from '../hooks/useMenu.ts'
import type { Pagina, Tema } from '../types'

// Cada ícone é o "d" de um path desenhado em 24x24, só com traço
const ITENS: { pagina: Pagina; nome: string; icone: string }[] = [
  {
    pagina: 'chat',
    nome: 'Chat',
    icone: 'M4 5h16v11H9l-5 4z',
  },
  {
    pagina: 'servidores',
    nome: 'Servidores',
    icone: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  },
  {
    pagina: 'mapa',
    nome: 'Mapa',
    icone: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  },
  {
    pagina: 'apps',
    nome: 'Apps',
    icone: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  },
  {
    pagina: 'producao',
    nome: 'Produção',
    icone: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  },
]

const ICONE_LUA = 'M20 14.5A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z'
const ICONE_SOL =
  'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5'

interface Props {
  tema: Tema
  aoAlternarTema: () => void
  pagina: Pagina
  aoMudar: (pagina: Pagina) => void
  aoCriarEspacoHistorico: (elemento: HTMLElement | null) => void
}

function BarraLateral({
  tema,
  aoAlternarTema,
  pagina,
  aoMudar,
  aoCriarEspacoHistorico,
}: Props) {
  const rotuloTema = tema === 'claro' ? 'Usar tema escuro' : 'Usar tema claro'
  const redimensionarLargura = useLarguraBarra()
  const { redimensionar: redimensionarMenu, recolhido, alternarRecolhido } = useMenu()
  const menu = useRef<HTMLElement>(null)
  const rotuloRecolher = recolhido ? 'Expandir menu' : 'Recolher menu'

  return (
    <aside className={recolhido ? 'barra-lateral recolhida' : 'barra-lateral'}>
      <div className="barra-lateral-topo">
        <span className="barra-lateral-marca">Jarvis</span>
        <button
          type="button"
          className="barra-lateral-acao"
          title={rotuloTema}
          aria-label={rotuloTema}
          onClick={aoAlternarTema}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={tema === 'claro' ? ICONE_LUA : ICONE_SOL} />
          </svg>
        </button>
        <button
          type="button"
          className="barra-lateral-acao barra-lateral-recolher"
          title={rotuloRecolher}
          aria-label={rotuloRecolher}
          aria-expanded={!recolhido}
          onClick={alternarRecolhido}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={recolhido ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'} />
          </svg>
        </button>
      </div>

      {/* A altura só é ajustável quando há histórico embaixo para dividir o espaço */}
      <nav ref={menu} className={pagina === 'chat' ? 'ajustavel' : undefined}>
        {ITENS.map((item) => (
          <button
            key={item.pagina}
            className={pagina === item.pagina ? 'ativa' : ''}
            aria-current={pagina === item.pagina ? 'page' : undefined}
            title={recolhido ? item.nome : undefined}
            onClick={() => aoMudar(item.pagina)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={item.icone} />
            </svg>
            <span>{item.nome}</span>
          </button>
        ))}
      </nav>

      {pagina === 'chat' && (
        <div
          className="barra-lateral-divisoria"
          title="Arraste para dividir o espaço"
          onPointerDown={(e) => {
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId) || !menu.current) return
            redimensionarMenu(e.clientY - menu.current.getBoundingClientRect().top)
          }}
        />
      )}

      {/* Só é escondido fora do Chat, para o histórico não recarregar a cada volta */}
      <div
        className="barra-lateral-historico"
        ref={aoCriarEspacoHistorico}
        hidden={pagina !== 'chat'}
      />

      <div
        className="barra-lateral-alca"
        title="Arraste para redimensionar"
        onPointerDown={(e) => {
          e.preventDefault() // não seleciona texto durante o arraste
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          // A barra começa na borda esquerda: a posição do ponteiro é a largura
          if (e.currentTarget.hasPointerCapture(e.pointerId)) redimensionarLargura(e.clientX)
        }}
      />
    </aside>
  )
}

export default BarraLateral
