import { useLocation, useNavigate } from 'react-router-dom'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

// Wraps a handler so a signed-out visitor is sent to Sign in and then back to this page (the click is not replayed)
export default function useRequireSignIn() {
  const { state } = useStore()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  return (fn) => (...args) => (currentUser(state) ? fn(...args) : navigate('/login', { state: { from: pathname + search } }))
}
