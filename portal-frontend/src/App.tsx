import { useState } from 'react'
import Chat from './pages/Chat.tsx'
import Servidores from './pages/Servidores.tsx'
import Mapa from './pages/Mapa.tsx'

function App() {
  const [pagina, setPagina] = useState<'chat' | 'servidores' | 'mapa'>('chat')

  return (
    <>
      <nav className="navegacao">
        <button className={pagina === 'chat' ? 'ativa' : ''} onClick={() => setPagina('chat')}>
          Chat
        </button>
        <button
          className={pagina === 'servidores' ? 'ativa' : ''}
          onClick={() => setPagina('servidores')}
        >
          Servidores
        </button>
        <button className={pagina === 'mapa' ? 'ativa' : ''} onClick={() => setPagina('mapa')}>
          Mapa
        </button>
      </nav>

      {/* O Chat só é escondido, para não perder a conversa */}
      <div hidden={pagina !== 'chat'}>
        <Chat />
      </div>
      {pagina === 'servidores' && <Servidores />}
      {pagina === 'mapa' && <Mapa />}
    </>
  )
}

export default App
