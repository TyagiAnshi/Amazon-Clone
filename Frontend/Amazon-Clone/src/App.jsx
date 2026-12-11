import { Outlet, ScrollRestoration } from 'react-router-dom'
import './App.css'
import CartSidebar from './components/CartSidebar'
import Navbar from './components/Navbar'
import { useStore } from './store/useStore'

// Shared layout: header and footer stay, the page changes in <Outlet />
export default function App() {
  const { state } = useStore()
  return (
    <>
      <Navbar />
      {state.problem && <p className="warn" role="alert">{state.problem}</p>}
      <div className="page">
        <div className="page-main"><Outlet /></div>
        <CartSidebar />
      </div>
      <footer className="footer">© 2026 Amazon Clone</footer>
      <ScrollRestoration />
    </>
  )
}
