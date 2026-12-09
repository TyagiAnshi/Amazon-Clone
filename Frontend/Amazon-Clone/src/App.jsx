import { Outlet, ScrollRestoration } from 'react-router-dom'
import './App.css'
import Navbar from './components/Navbar'
import { useStore } from './store/useStore'

// Shared layout: header and footer stay, the page changes in <Outlet />
export default function App() {
  const { saveFailed } = useStore()
  return (
    <>
      <Navbar />
      {saveFailed && <p className="warn" role="alert">Your cart and account details can’t be saved in this browser (private mode or storage full). They will be lost when you close the page.</p>}
      <Outlet />
      <footer className="footer">© 2026 Amazon Clone</footer>
      <ScrollRestoration />
    </>
  )
}
