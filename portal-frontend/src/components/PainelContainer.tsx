import type { Container } from '../types'

interface Props {
  container: Container
  aoFechar: () => void
}

function PainelContainer({ container, aoFechar }: Props) {
  const detalhes = [
    ['Status', container.online ? 'online' : 'offline'],
    ['Último sinal', `há ${container.segundosSemSinal.toFixed(0)}s`],
    ['CPU', container.cpu === null ? 'sem dados' : `${container.cpu.toFixed(2)}%`],
    ['Memória', container.memoriaMb === null ? 'sem dados' : `${container.memoriaMb.toFixed(1)} MB`],
    ['Servidor', container.host],
    ['Stack', container.stack || 'sem stack'],
    ['Container', container.nome],
    ['Imagem', container.imagem],
    ['Depende de', container.dependencias.join(', ') || 'nenhum'],
  ]

  return (
    <aside className="painel-container">
      <header>
        <h2>{container.servico}</h2>
        <button className="secundario" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <dl>
        {detalhes.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

export default PainelContainer
