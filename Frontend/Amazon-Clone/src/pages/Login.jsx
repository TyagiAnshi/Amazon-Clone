import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import usePageTitle from '../hooks/usePageTitle'
import useReturnPath from '../hooks/useReturnPath'
import { actions } from '../store/reducer'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'
import { EMAIL } from '../utils/validate'

const fields = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
]
const rules = {
  email: [(v) => EMAIL.test(v), 'Enter a valid email address.'],
  password: [(v) => v.length >= 8, 'Password must be at least 8 characters.'],
}

export default function Login() {
  usePageTitle('Sign in')
  const { state, dispatch } = useStore()
  const from = useReturnPath()
  const location = useLocation()
  if (currentUser(state)) return <Navigate to={from} replace />

  const onValid = ({ email }) => {
    const key = email.toLowerCase()
    if (!state.users.some((u) => u.email === key)) return { email: 'We couldn’t find an account with this email.' }
    dispatch(actions.signIn(key))
  }

  const footer = (
    <>
      <p className="muted">Demo mode: your password is checked for length only. It is never saved or sent anywhere.</p>
      <p>New here? <Link className="link" to="/register" state={location.state}>Create your account</Link></p>
    </>
  )
  return <AuthForm title="Sign in" fields={fields} rules={rules} submitLabel="Sign in" onValid={onValid} footer={footer} />
}
