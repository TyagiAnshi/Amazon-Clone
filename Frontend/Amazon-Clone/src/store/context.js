import { createContext } from 'react'

export const StoreContext = createContext(null)

export const initialState = { ready: false, problem: null, user: null, cart: [], wishlist: [], orders: [], addresses: [], pincode: '' }
