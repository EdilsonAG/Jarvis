import { useMemo } from 'react'
import Markdown, { defaultUrlTransform, type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Mensagem, Modo } from '../types'
import ArquivoLocal from './ArquivoLocal.tsx'

interface Props {
  mensagem: Mensagem
  carregando: boolean
  modo: Modo
}

function ehLocal(href: string) {
  return !/^(https?:\/\/|mailto:|#)/i.test(href)
}

// O padrão apagaria "C:/..." e "file:///...". O href local nunca vai cru para a
// página: o ArquivoLocal só o usa como parâmetro do /api/arquivos.
function manterLocal(url: string) {
  return ehLocal(url) ? url : defaultUrlTransform(url)
}

function Message({ mensagem, carregando, modo }: Props) {
  const doAssistente = mensagem.papel === 'assistant'

  // useMemo: componentes novos a cada render reiniciariam os vídeos
  const componentes = useMemo<Components>(
    () => ({
      a(props) {
        const atributos = { ...props }
        delete atributos.node
        const { href = '' } = atributos
        return ehLocal(href) ? <ArquivoLocal href={href} modo={modo} /> : <a {...atributos} />
      },
      img(props) {
        const atributos = { ...props }
        delete atributos.node
        const src = String(atributos.src ?? '')
        return ehLocal(src) ? <ArquivoLocal href={src} modo={modo} /> : <img {...atributos} />
      },
    }),
    [modo],
  )

  return (
    <div className={`message ${mensagem.papel}`}>
      {mensagem.ferramentas.length > 0 && (
        <ul className="ferramentas">
          {mensagem.ferramentas.map((ferramenta, i) => (
            <li key={i}>⚙ {ferramenta}</li>
          ))}
        </ul>
      )}

      {mensagem.imagens && mensagem.imagens.length > 0 && (
        <ul className="miniaturas">
          {mensagem.imagens.map((url) => (
            <li key={url}>
              <img src={url} alt="Imagem enviada" />
            </li>
          ))}
        </ul>
      )}

      {mensagem.texto ? (
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={doAssistente ? componentes : undefined}
          urlTransform={doAssistente ? manterLocal : undefined}
        >
          {mensagem.texto}
        </Markdown>
      ) : (
        carregando && <p className="pensando">pensando…</p>
      )}
    </div>
  )
}

export default Message
