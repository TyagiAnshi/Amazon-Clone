import { Outlet } from 'react-router-dom'
import { useStore } from '../store/useStore'

// Sign-in-dependent pages wait here until the server has said who (if anyone) is signed in, so they never redirect too early
export default function WaitForSession() {
  const { state } = useStore()
  return state.ready ? <Outlet /> : <p className="muted loading" role="status">Loading…</p>
}
