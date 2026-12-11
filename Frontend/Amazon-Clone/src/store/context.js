import { createContext } from 'react'
import { products as bundled } from '../data/products'

export const StoreContext = createContext(null)

export const initialState = { ready: false, problem: null, user: null, cart: [], wishlist: [], orders: [], addresses: [], wallet: { balance: 0, transactions: [] }, pincode: '', products: bundled, catalogue: 'bundled' }
