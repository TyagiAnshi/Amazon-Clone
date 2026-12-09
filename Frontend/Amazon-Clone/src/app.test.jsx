import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { routes } from './router'
import StoreProvider from './store/StoreProvider'

const KEY = 'amazon-clone:v1'
const seed = (data) => localStorage.setItem(KEY, JSON.stringify(data))

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<StoreProvider><RouterProvider router={router} /></StoreProvider>)
  return router
}
const click = (name, role = 'button') => fireEvent.click(screen.getByRole(role, { name }))
const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const headerCart = (n) => screen.getByRole('link', { name: `Cart, ${n} ${n === 1 ? 'item' : 'items'}` })

beforeEach(() => {
  localStorage.clear()
  window.scrollTo = () => {}
})
afterEach(cleanup)

describe('cart', () => {
  it('adds from a product page, then shows in the header, sidebar and cart page', async () => {
    renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    expect(headerCart(0)).toBeTruthy()
    expect(screen.queryByRole('complementary', { name: 'Your cart' })).toBeNull()

    click('Add to cart')
    expect(headerCart(1)).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('Added to cart')
    expect(screen.getByRole('complementary', { name: 'Your cart' })).toBeTruthy()

    click('Go to Cart', 'link')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(screen.getAllByText('₹59,900').length).toBeGreaterThan(0)
  })

  it('changes quantity, updates the subtotal and removes the last item', async () => {
    seed({ cart: [{ id: 1, qty: 1 }] })
    renderAt('/cart')
    await screen.findByRole('heading', { name: 'Shopping Cart' })

    click('Increase quantity of Apple AirPods Max')
    expect(headerCart(2)).toBeTruthy()
    expect(screen.getAllByText('₹1,19,800').length).toBeGreaterThan(0)

    click('Decrease quantity of Apple AirPods Max')
    click('Remove Apple AirPods Max')
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeTruthy()
    expect(headerCart(0)).toBeTruthy()
  })

  it('stops at the stock limit', async () => {
    renderAt('/product/13') // only 1 in stock
    await screen.findByRole('heading', { name: 'Apple MagSafe Battery Pack' })
    expect(screen.getByText('Only 1 left in stock')).toBeTruthy()
    click('Add to cart')
    expect(screen.getByRole('button', { name: 'Add to cart' }).disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('Maximum quantity')
  })

  it('Buy Now adds the item and opens the cart', async () => {
    const router = renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Buy Now')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(router.state.location.pathname).toBe('/cart')
    expect(headerCart(1)).toBeTruthy()
  })

  it('Add all adds each ticked item once', async () => {
    renderAt('/product/8')
    await screen.findByRole('heading', { name: 'Lenovo Yoga 920 Laptop' })
    click('Add all 3 to Cart')
    expect(headerCart(3)).toBeTruthy()
  })
})

describe('saved data', () => {
  it('keeps the cart after the page is reloaded', async () => {
    renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Add to cart')
    cleanup() // closes the page; the browser storage stays
    renderAt('/cart')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(headerCart(1)).toBeTruthy()
  })

  it('survives corrupted saved data by starting empty', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(KEY, '{not json')
    renderAt('/cart')
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeTruthy()
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('ignores a tampered quantity', async () => {
    seed({ cart: [{ id: 1, qty: 99999 }, { id: 424242, qty: 1 }] })
    renderAt('/cart')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(headerCart(10)).toBeTruthy()
  })
})

describe('accounts and checkout', () => {
  it('sends a signed-out visitor from checkout to Sign in', async () => {
    seed({ cart: [{ id: 1, qty: 1 }] })
    const router = renderAt('/checkout')
    await screen.findByRole('heading', { name: 'Sign in' })
    expect(router.state.location.pathname).toBe('/login')
  })

  it('checks the sign-in form and refuses an unknown email', async () => {
    renderAt('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    click('Sign in')
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual(['Enter a valid email address.', 'Password must be at least 8 characters.'])

    fill('Email', 'nobody@example.com')
    fill('Password', 'longenough1')
    click('Sign in')
    expect(screen.getByRole('alert').textContent).toContain('couldn’t find an account')
  })

  it('registers, signs out and signs back in', async () => {
    const router = renderAt('/register')
    await screen.findByRole('heading', { name: 'Create account' })
    fill('Your name', 'Asha Rao')
    fill('Email', 'Asha@Example.com')
    fill(/^Password/, 'longenough1')
    fill('Re-enter password', 'different123')
    click('Create your account')
    expect(screen.getByRole('alert').textContent).toBe('Passwords do not match.')

    fill('Re-enter password', 'longenough1')
    click('Create your account')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(screen.getByText('Hello, Asha')).toBeTruthy()

    router.navigate('/account')
    await screen.findByRole('heading', { name: 'Your Account' })
    click('Sign out')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(screen.getByText('Hello, sign in')).toBeTruthy()

    router.navigate('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    fill('Email', 'asha@example.com')
    fill('Password', 'longenough1')
    click('Sign in')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(screen.getByText('Hello, Asha')).toBeTruthy()
  })

  it('refuses to register the same email twice', async () => {
    seed({ users: [{ name: 'Asha', email: 'asha@example.com' }] })
    renderAt('/register')
    await screen.findByRole('heading', { name: 'Create account' })
    fill('Your name', 'Other')
    fill('Email', 'ASHA@example.com')
    fill(/^Password/, 'longenough1')
    fill('Re-enter password', 'longenough1')
    click('Create your account')
    expect(screen.getByRole('alert').textContent).toContain('already exists')
  })

  it('places an order: validates the address, empties the cart, and lists the order', async () => {
    seed({ cart: [{ id: 15, qty: 2 }], users: [{ name: 'Asha Rao', email: 'asha@example.com' }], session: 'asha@example.com' })
    const router = renderAt('/checkout')
    await screen.findByRole('heading', { name: 'Checkout' })

    click('Place your order')
    expect(screen.getAllByRole('alert')).toHaveLength(6)
    expect(router.state.location.pathname).toBe('/checkout')

    fill('Full name', 'Asha Rao')
    expect(screen.getAllByRole('alert')).toHaveLength(5) // editing a field clears only its own error
    fill('Mobile number', '12345') // invalid
    fill('Pincode', '201309')
    fill('Flat, house no., street', '12 Park Road')
    fill('Town / City', 'Noida')
    fill('State', 'Uttar Pradesh')
    click('Place your order')
    expect(screen.getAllByRole('alert')).toHaveLength(1)

    fill('Mobile number', '9876543210')
    click('Place your order')
    await screen.findByRole('heading', { name: /^Order # OD/ })
    expect(screen.getByRole('status').textContent).toContain('Order placed')
    expect(screen.getByText('Cash on Delivery')).toBeTruthy()
    expect(screen.getByText('₹1,198')).toBeTruthy() // 2 x 599
    expect(headerCart(0)).toBeTruthy()

    router.navigate('/orders')
    await screen.findByRole('heading', { name: 'Your Orders' })
    expect(screen.getByText(/Order #/)).toBeTruthy()
  })

  it('does not show one customer’s order to another', async () => {
    const order = { id: 'ODX1', email: 'asha@example.com', date: '2026-12-10T10:00:00Z', payment: 'cod', items: [{ id: 1, qty: 1, price: 100 }], address: {} }
    seed({ orders: [order], users: [{ name: 'Ravi', email: 'ravi@example.com' }, { name: 'Asha', email: 'asha@example.com' }], session: 'ravi@example.com' })
    renderAt('/orders/ODX1')
    expect(await screen.findByRole('heading', { name: 'Order not found' })).toBeTruthy()
  })
})

describe('wish list and navigation', () => {
  it('saves a product to the wish list and shows it there', async () => {
    renderAt('/product/3')
    await screen.findByRole('heading', { name: 'Faux Leather Backpack' })
    click('♡ Add to Wish List')
    click('View your Wish List', 'link')
    await screen.findByRole('heading', { name: 'Your Wish List' })
    expect(screen.getAllByRole('link', { name: 'Faux Leather Backpack' }).length).toBeGreaterThan(0)
    click('Remove from list')
    expect(await screen.findByRole('heading', { name: 'Your Wish List is empty' })).toBeTruthy()
  })

  it('opens real listings from the navigation bar and handles unknown or empty sections', async () => {
    renderAt('/c/deals')
    await screen.findByRole('heading', { name: 'Today’s Deals' })
    expect(screen.getAllByRole('article').length).toBe(16)
    cleanup()

    renderAt('/c/grocery')
    expect(await screen.findByRole('heading', { name: 'Grocery' })).toBeTruthy()
    expect(screen.getByText(/isn’t available in the demo/)).toBeTruthy()
    cleanup()

    renderAt('/c/<script>')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy()
  })

  it('shows not-found for unknown products and pages', async () => {
    renderAt('/product/1abc')
    expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeTruthy()
    cleanup()
    renderAt('/nope')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy()
  })
})

describe('product reviews', () => {
  const user = { name: 'Asha Rao', email: 'asha@example.com' }

  it('sends a signed-out visitor to sign in', async () => {
    const router = renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Write a product review')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('validates, saves and shows a signed-in user’s review, replacing an older one', async () => {
    seed({ users: [user], session: user.email })
    renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Write a product review')
    click('Submit review')
    expect(screen.getAllByRole('alert').length).toBe(3)

    fill('Rating (1-5)', '5')
    fill('Headline', 'Great sound')
    fireEvent.change(screen.getByLabelText('Your review'), { target: { value: '<b>Loved</b> every minute of it' } })
    click('Submit review')
    expect(await screen.findByText('Great sound')).toBeTruthy()
    expect(screen.getByText('<b>Loved</b> every minute of it')).toBeTruthy() // shown as text, never as markup

    click('Write a product review')
    fill('Rating (1-5)', '4')
    fill('Headline', 'Updated view')
    fireEvent.change(screen.getByLabelText('Your review'), { target: { value: 'Still very good overall' } })
    click('Submit review')
    expect(await screen.findByText('Updated view')).toBeTruthy()
    expect(screen.queryByText('Great sound')).toBeNull()
  })
})
