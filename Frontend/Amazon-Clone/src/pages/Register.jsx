import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import usePageTitle from '../hooks/usePageTitle'
import useReturnPath from '../hooks/useReturnPath'
import { ApiError, formErrors } from '../api/client'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'
import { EMAIL } from '../utils/validate'

const fields = [
  { name: 'name', label: 'Your name', autoComplete: 'name', maxLength: 60 },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password (at least 8 characters)', type: 'password', autoComplete: 'new-password' },
  { name: 'confirm', label: 'Re-enter password', type: 'password', autoComplete: 'new-password' },
]
const rules = {
  name: [(v) => v.length >= 2, 'Enter your name.'],
  email: [(v) => EMAIL.test(v), 'Enter a valid email address.'],
  password: [(v) => v.length >= 8, 'Password must be at least 8 characters.'],
  confirm: [(v, all) => v === all.password, 'Passwords do not match.'],
}

export default function Register() {
  usePageTitle('Create account')
  const { state, actions } = useStore()
  const from = useReturnPath()
  const location = useLocation()
  if (currentUser(state)) return <Navigate to={from} replace />

  const onValid = async ({ name, email, password }) => {
    try {
      await actions.register(name, email, password)
    } catch (err) {
      return err instanceof ApiError && err.code === 'EMAIL_TAKEN' ? { email: 'An account with this email already exists. Please sign in.' } : formErrors(err)
    }
  }

  const footer = (
    <>
      <p className="muted">Your password is stored hashed on the server, never as plain text.</p>
      <p>Already have an account? <Link className="link" to="/login" state={location.state}>Sign in</Link></p>
    </>
  )
  return <AuthForm title="Create account" fields={fields} rules={rules} submitLabel="Create your account" onValid={onValid} footer={footer} />
}
