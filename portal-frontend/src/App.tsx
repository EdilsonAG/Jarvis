import { useRef, useState } from 'react'
import BarraLateral from './components/BarraLateral.tsx'
import type { ControleChat, Modo, Pagina } from './types'
import Chat from './pages/Chat.tsx'
import Servidores from './pages/Servidores.tsx'
import Mapa from './pages/Mapa.tsx'
import Apps from './pages/Apps.tsx'
import Producao from './pages/Producao.tsx'
import { useTema } from './hooks/useTema.ts'

function App() {
  const [pagina, setPagina] = useState<Pagina>('chat')
  const [espacoHistorico, setEspacoHistorico] = useState<HTMLElement | null>(null)
  const chat = useRef<ControleChat>(null)
  const { tema, alternarTema } = useTema()

  function abrirChat(modo: Modo) {
    chat.current?.abrirModo(modo)
    setPagina('chat')
  }

  return (
    <>
      <BarraLateral
        tema={tema}
        aoAlternarTema={alternarTema}
        pagina={pagina}
        aoMudar={setPagina}
        aoCriarEspacoHistorico={setEspacoHistorico}
      />

      {/* O Chat só é escondido, para não perder a conversa */}
      <div hidden={pagina !== 'chat'}>
        <Chat ref={chat} espacoHistorico={espacoHistorico} />
      </div>
      {pagina === 'servidores' && <Servidores />}
      {pagina === 'mapa' && <Mapa tema={tema} />}
      {pagina === 'apps' && <Apps />}
      {pagina === 'producao' && <Producao aoAbrirChat={abrirChat} />}
    </>
  )
}

export default App
