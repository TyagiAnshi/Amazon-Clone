import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

// Pages inside this route need a signed-in user; everyone else is sent to Sign in and back afterwards
export default function RequireAuth() {
  const { state } = useStore()
  const { pathname } = useLocation()
  return currentUser(state) ? <Outlet /> : <Navigate to="/login" state={{ from: pathname }} replace />
}
