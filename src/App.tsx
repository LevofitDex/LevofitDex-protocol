import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Nav from './components/Nav'
import { ScrollProgress } from './components/Motion'
import Home from './pages/Home'
import Terminal from './pages/Terminal'
import { Docs, Privacy, Risk, Terms } from './pages/Docs'
import { BoardProvider } from './lib/market'
import { LivePoller } from './lib/live'
import { ChainPoller } from './lib/rpc'

function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      {children}
    </>
  )
}

export default function App() {
  const { pathname, hash } = useLocation()

  // anchor links from any route, and a fresh scroll position on route change
  useEffect(() => {
    if (hash) {
      const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
      return () => window.clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <BoardProvider>
      <LivePoller />
      <ChainPoller />
      <ScrollProgress />
      <a className="skip" href="#main">Skip to content</a>
      <Routes>
        <Route path="/terminal" element={<Terminal />} />
        <Route path="/docs" element={<Chrome><Docs /></Chrome>} />
        <Route path="/terms" element={<Chrome><Terms /></Chrome>} />
        <Route path="/privacy" element={<Chrome><Privacy /></Chrome>} />
        <Route path="/risk" element={<Chrome><Risk /></Chrome>} />
        <Route path="*" element={<Chrome><Home /></Chrome>} />
      </Routes>
    </BoardProvider>
  )
}
