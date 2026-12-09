import { Link } from 'react-router-dom'
import usePageTitle from '../hooks/usePageTitle'

// Full-page message: 404s, errors and empty states
export default function Notice({ title, message, cta = 'Go to the home page' }) {
  usePageTitle(title)
  return (
    <main className="notice">
      <h1>{title}</h1>
      <p>{message}</p>
      <Link to="/" className="btn">{cta}</Link>
    </main>
  )
}
