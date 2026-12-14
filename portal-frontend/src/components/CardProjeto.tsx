import type { EtapaPedido, ProjetoAgrupado, VideoAgrupado } from '../types'
import PastaProducao from './PastaProducao.tsx'

const ETAPAS: Record<EtapaPedido, string> = {
  pedidos: 'Na fila',
  em_andamento: 'Em andamento',
  concluidos: 'Concluído',
}

const LIMITE_PEDIDOS = 10

interface Props {
  projeto: ProjetoAgrupado
  aoAbrirVideo: (video: VideoAgrupado) => void
  aoAbrirChat: () => void
}

function CardProjeto({ projeto, aoAbrirVideo, aoAbrirChat }: Props) {
  const { nome, pastas, fila } = projeto
  const recentes = [...fila]
    .sort((a, b) => Date.parse(b.atualizadoEm) - Date.parse(a.atualizadoEm))
    .slice(0, LIMITE_PEDIDOS)

  return (
    <article className="card-servidor">
      <header>
        <h2>{nome.charAt(0).toUpperCase() + nome.slice(1)}</h2>
        <button type="button" className="secundario" onClick={aoAbrirChat}>
          Abrir chat
        </button>
      </header>

      {recentes.length > 0 && (
        <section>
          <h3>Fila</h3>
          <ul className="fila">
            {recentes.map((pedido) => (
              <li key={`${pedido.etapa}/${pedido.arquivo}`}>
                <span>{pedido.arquivo.replace(/\.md$/, '')}</span>
                <span className={`selo ${pedido.etapa}`}>{ETAPAS[pedido.etapa]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3>Vídeos</h3>
        {pastas.length === 0 ? (
          <p className="sem-videos">Ainda não há vídeos neste projeto. Assim que um ficar pronto, ele aparece aqui.</p>
        ) : (
          pastas.map((pasta, indice) => (
            <PastaProducao
              key={pasta.pasta}
              projeto={nome}
              pasta={pasta}
              comecaAberta={indice === 0}
              aoAbrirVideo={aoAbrirVideo}
            />
          ))
        )}
      </section>
    </article>
  )
}

export default CardProjeto
