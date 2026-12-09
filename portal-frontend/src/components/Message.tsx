import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Mensagem } from '../types'

interface Props {
  mensagem: Mensagem
  carregando: boolean
}

function Message({ mensagem, carregando }: Props) {
  return (
    <div className={`message ${mensagem.papel}`}>
      {mensagem.ferramentas.length > 0 && (
        <ul className="ferramentas">
          {mensagem.ferramentas.map((ferramenta, i) => (
            <li key={i}>⚙ {ferramenta}</li>
          ))}
        </ul>
      )}

      {mensagem.texto ? (
        <Markdown remarkPlugins={[remarkGfm]}>{mensagem.texto}</Markdown>
      ) : (
        carregando && <p className="pensando">pensando…</p>
      )}
    </div>
  )
}

export default Message
