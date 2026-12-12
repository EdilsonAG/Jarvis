interface Props {
  nome: string
  valor: number | null
}

function nivel(valor: number) {
  if (valor > 90) return 'critico'
  if (valor >= 70) return 'alerta'
  return 'normal'
}

function BarraUso({ nome, valor }: Props) {
  return (
    <div className="barra-uso">
      <div className="barra-rotulo">
        <span>{nome}</span>
        <span>{valor === null ? 'sem dados' : `${valor.toFixed(1)}%`}</span>
      </div>
      <div className="barra-trilho">
        {valor !== null && (
          <div className={`barra-preenchida ${nivel(valor)}`} style={{ width: `${valor}%` }} />
        )}
      </div>
    </div>
  )
}

export default BarraUso
