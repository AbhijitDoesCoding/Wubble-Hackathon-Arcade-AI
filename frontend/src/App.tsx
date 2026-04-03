import { useState } from 'react'
import { MusicProvider } from './context/MusicContext'
import Home from './components/Home'
import IntensityBar from './components/IntensityBar'
import MusicControlPanel from './components/MusicControlPanel'
import Dodger from './games/Dodger'
import './App.css'

function App() {
  const [activeGame, setActiveGame] = useState<'home' | 'dodger'>('home')

  return (
    <MusicProvider isGameActive={activeGame !== 'home'}>
      <div className="min-h-screen bg-black text-white font-sans selection:bg-yellow-400 selection:text-black">
        <nav className="p-6 flex justify-between items-center max-w-6xl mx-auto">
          <div 
            className="text-2xl font-black tracking-tighter cursor-pointer hover:text-yellow-400 transition-colors"
            onClick={() => setActiveGame('home')}
          >
            🕹️ ARCADE <span className="text-zinc-500">AI</span>
          </div>
          <div className="flex items-center gap-4">
            <IntensityBar />
            <MusicControlPanel />
          </div>
        </nav>

        <main className="max-w-6xl mx-auto p-6">
          {activeGame === 'home' && <Home onSelectGame={setActiveGame} />}
          {activeGame === 'dodger' && <Dodger />}
        </main>

        <footer className="fixed bottom-0 w-full p-6 text-center text-zinc-600 text-sm font-mono">
          BUILT WITH WUBBLE AI // 2024
        </footer>
      </div>
    </MusicProvider>
  )
}

export default App
