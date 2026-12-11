import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import usePageTitle from '../hooks/usePageTitle'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'

export default function Account() {
  usePageTitle('Your Account')
  const { state, actions } = useStore()
  const [leaving, setLeaving] = useState(false)
  const user = currentUser(state)

  // one redirect only: home after signing out here, otherwise to Sign in and back
  if (!user) return <Navigate to={leaving ? '/' : '/login'} state={leaving ? null : { from: '/account' }} replace />

  const signOut = async () => {
    setLeaving(true)
    if (!(await actions.signOut())) setLeaving(false) // still signed in; the banner says why
  }

  return (
    <main className="notice account">
      <h1>Your Account</h1>
      <p><b>{user.name}</b><br />{user.email}</p>
      <nav>
        <Link className="link" to="/orders">Your Orders ({state.orders.length})</Link>
        <Link className="link" to="/wishlist">Your Wish List ({state.wishlist.length})</Link>
      </nav>
      <button className="btn" onClick={signOut}>Sign out</button>
    </main>
  )
}
