import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import usePageTitle from '../hooks/usePageTitle'
import { actions } from '../store/reducer'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

export default function Account() {
  usePageTitle('Your Account')
  const { state, dispatch } = useStore()
  const [leaving, setLeaving] = useState(false)
  const user = currentUser(state)

  // one redirect only: home after signing out here, otherwise to Sign in and back
  if (!user) return <Navigate to={leaving ? '/' : '/login'} state={leaving ? null : { from: '/account' }} replace />

  const orders = state.orders.filter((o) => o.email === user.email).length
  const signOut = () => {
    setLeaving(true)
    dispatch(actions.signOut())
  }

  return (
    <main className="notice account">
      <h1>Your Account</h1>
      <p><b>{user.name}</b><br />{user.email}</p>
      <nav>
        <Link className="link" to="/orders">Your Orders ({orders})</Link>
        <Link className="link" to="/wishlist">Your Wish List ({state.wishlist.length})</Link>
      </nav>
      <button className="btn" onClick={signOut}>Sign out</button>
    </main>
  )
}
