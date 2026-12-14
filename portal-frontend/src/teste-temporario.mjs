import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
})
const { default: Message } = await vite.ssrLoadModule('/src/components/Message.tsx')
const texto = [
  '[rel](projetos/x/folha.jpg)',
  '[abs](C:/Users/a/folha%20um.png)',
  '[file](file:///C:/a/ação.webp)',
  '![md](projetos/x/img.gif)',
  '[v](saida/clip.mp4)',
  '[py](scripts/a.py)',
  '[web](https://exemplo.com/a.png)',
  '[mail](mailto:a@b.com)',
  '[ancora](#topo)',
  'nota[^1]',
  '[^1]: rodapé',
].join('\n\n')

for (const papel of ['assistant', 'user']) {
  console.log('==', papel)
  const mensagem = { papel, texto, ferramentas: [] }
  const props = { mensagem, carregando: false, modo: 'monitor' }
  console.log(renderToStaticMarkup(createElement(Message, props)).replaceAll('<p>', '\n<p>'))
}
await vite.close()
