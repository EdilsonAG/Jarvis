import { useState } from 'react'
import BarraLateral from './components/BarraLateral.tsx'
import type { Pagina } from './types'
import Chat from './pages/Chat.tsx'
import Servidores from './pages/Servidores.tsx'
import Mapa from './pages/Mapa.tsx'
import Apps from './pages/Apps.tsx'

function App() {
  const [pagina, setPagina] = useState<Pagina>('chat')
  const [espacoHistorico, setEspacoHistorico] = useState<HTMLElement | null>(null)

  return (
    <>
      <BarraLateral
        pagina={pagina}
        aoMudar={setPagina}
        aoCriarEspacoHistorico={setEspacoHistorico}
      />

      {/* O Chat só é escondido, para não perder a conversa */}
      <div hidden={pagina !== 'chat'}>
        <Chat espacoHistorico={espacoHistorico} />
      </div>
      {pagina === 'servidores' && <Servidores />}
      {pagina === 'mapa' && <Mapa />}
      {pagina === 'apps' && <Apps />}
    </>
  )
}

export default App
