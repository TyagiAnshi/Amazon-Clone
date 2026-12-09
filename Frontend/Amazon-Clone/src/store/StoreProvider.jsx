import { useEffect, useMemo, useReducer, useSyncExternalStore } from 'react'
import { getSaveFailed, parseJson, readStore, subscribeSaveStatus, writeStore } from '../utils/storage'
import { StoreContext } from './context'
import { actions, reducer } from './reducer'
import { sanitize } from './sanitize'

const KEY = 'amazon-clone:v1'

// Cart, wish list, accounts and orders live in the browser until a backend exists
export default function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => sanitize(readStore(KEY)))
  const saveFailed = useSyncExternalStore(subscribeSaveStatus, getSaveFailed)

  useEffect(() => writeStore(KEY, state), [state])

  // keep other open tabs in step
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && dispatch(actions.replace(sanitize(parseJson(e.newValue))))
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(() => ({ state, dispatch, saveFailed }), [state, saveFailed])
  return <StoreContext value={value}>{children}</StoreContext>
}
