import { useEffect, useMemo, useReducer } from 'react'
import { initialState, StoreContext } from './context'
import { createActions } from './actions'

// `set` takes a patch or a function of the current state
const reducer = (state, change) => ({ ...state, ...(typeof change === 'function' ? change(state) : change) })

// Holds the signed-in user, cart, wish list and orders. They live on the server; this is the browser's copy of them.
export default function StoreProvider({ children }) {
  const [state, set] = useReducer(reducer, initialState)
  const actions = useMemo(() => createActions(set), [])
  useEffect(() => {
    actions.sync(state)
  }, [actions, state])

  useEffect(() => {
    let live = true
    actions.boot(() => live)
    return () => { live = false }
  }, [actions])

  const value = useMemo(() => ({ state, actions }), [state, actions])
  return <StoreContext value={value}>{children}</StoreContext>
}
