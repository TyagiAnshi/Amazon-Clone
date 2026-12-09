import { useLocation } from 'react-router-dom'

// Where to go after signing in. Only same-site paths are accepted, so a crafted link cannot send people elsewhere.
export default function useReturnPath() {
  const from = useLocation().state?.from
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/'
}
