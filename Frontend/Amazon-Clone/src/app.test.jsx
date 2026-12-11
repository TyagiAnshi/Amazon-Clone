import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { couponProducts } from './data/coupons'
import { products } from './data/products'
import { routes } from './router'
import StoreProvider from './store/StoreProvider'
import { installFakeApi } from './test/fakeApi'

const asha = { name: 'Asha Rao', email: 'asha@example.com' }
const address = { fullName: 'Asha Rao', phone: '9876543210', pincode: '110001', line1: '1 Main Road', city: 'Delhi', state: 'Delhi' }
const anOrder = (n) => ({ id: `OD${n}`, date: '2026-12-10T10:00:00.000Z', payment: 'cod', address, items: [{ id: 15, qty: 1, price: 599 }] })
const couponList = couponProducts(products)
let server

// `signedIn` starts the fake server with Asha signed in; other options seed her data
function renderAt(path, { signedIn = false, ...data } = {}) {
  server = installFakeApi({ user: signedIn ? asha : null, ...data })
  return openAt(path)
}
// opens another page load against the same server (like a refresh)
function openAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<StoreProvider><RouterProvider router={router} /></StoreProvider>)
  return router
}
const click = (name, role = 'button') => fireEvent.click(screen.getByRole(role, { name }))
const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const headerCart = (n) => screen.findByRole('link', { name: `Cart, ${n} ${n === 1 ? 'item' : 'items'}` })

beforeEach(() => {
  localStorage.clear()
  window.scrollTo = () => {}
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('cart', () => {
  it('lets a signed-out visitor fill a cart that stays in the browser, then asks them to sign in to check out', async () => {
    const router = renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Add to cart')
    await headerCart(1)
    expect(server.world.calls).not.toContain('POST /cart/items')
    expect(JSON.parse(localStorage.getItem('guestCart'))).toEqual([{ id: 1, qty: 1 }])
    cleanup()
    openAt('/cart') // a reload keeps it
    await headerCart(1)
    click('Proceed to Buy', 'link')
    await waitFor(() => expect(router.state.location.pathname).not.toBe('/checkout'))
  })

  it('ignores a damaged browser cart and keeps only valid lines', async () => {
    localStorage.setItem('guestCart', JSON.stringify([{ id: 1, qty: 99 }, { id: 1, qty: 2 }, { id: 'x', qty: 1 }, null]))
    renderAt('/cart')
    await headerCart(2)
    localStorage.setItem('guestCart', '{not json')
    cleanup()
    renderAt('/cart')
    await headerCart(0)
  })

  it('moves the browser cart into the account when the visitor signs in', async () => {
    const router = renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Add to cart')
    await headerCart(1)
    router.navigate('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    server.addUser(asha)
    fill('Email', asha.email)
    fill('Password', 'longenough1')
    click('Sign in')
    await screen.findByText('Hello, Asha')
    await headerCart(1)
    expect(server.world.calls).toContain('POST /cart/items')
    expect(localStorage.getItem('guestCart')).toBeNull()
  })

  it('keeps the browser cart and says so when it cannot be moved into the account', async () => {
    const router = renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Add to cart')
    await headerCart(1)
    router.navigate('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    server.addUser(asha)
    server.failNext('POST', /^\/cart\/items$/, 500, 'SERVER_ERROR', 'Something went wrong. Please try again.')
    fill('Email', asha.email)
    fill('Password', 'longenough1')
    click('Sign in')
    await screen.findByText('Hello, Asha')
    expect(localStorage.getItem('guestCart')).not.toBeNull()
  })

  it('adds from a product page, then shows in the header, sidebar and cart page', async () => {
    renderAt('/product/1', { signedIn: true })
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    await headerCart(0)
    expect(screen.queryByRole('complementary', { name: 'Your cart' })).toBeNull()

    click('Add to cart')
    await headerCart(1)
    expect(screen.getByRole('status').textContent).toContain('Added to cart')
    expect(screen.getByRole('complementary', { name: 'Your cart' })).toBeTruthy()

    click('Go to Cart', 'link')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(screen.getAllByText('₹56,905').length).toBeGreaterThan(0)
  })

  it('changes quantity, updates the subtotal and removes the last item', async () => {
    renderAt('/cart', { signedIn: true, cart: [{ productId: 1, qty: 1 }] })
    await screen.findByRole('heading', { name: 'Shopping Cart' })

    click('Increase quantity of Apple AirPods Max')
    await headerCart(2)
    expect(screen.getAllByText('₹1,13,810').length).toBeGreaterThan(0)

    click('Decrease quantity of Apple AirPods Max')
    await headerCart(1)
    click('Remove Apple AirPods Max')
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeTruthy()
    await headerCart(0)
  })

  it('stops at the stock limit', async () => {
    renderAt('/product/13', { signedIn: true }) // only 1 in stock
    await screen.findByRole('heading', { name: 'Apple MagSafe Battery Pack' })
    expect(screen.getByText('Only 1 left in stock')).toBeTruthy()
    click('Add to cart')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add to cart' }).disabled).toBe(true))
    expect(screen.getByRole('status').textContent).toContain('Maximum quantity')
  })

  it('Buy Now adds the item and opens the cart', async () => {
    const router = renderAt('/product/1', { signedIn: true })
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Buy Now')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(router.state.location.pathname).toBe('/cart')
    await headerCart(1)
  })

  it('Add all adds each ticked item once', async () => {
    renderAt('/product/8', { signedIn: true })
    await screen.findByRole('heading', { name: 'Lenovo Yoga 920 Laptop' })
    click('Add all 3 to Cart')
    await headerCart(3)
  })
})

describe('server data and failures', () => {
  it('keeps the cart after the page is reloaded', async () => {
    renderAt('/product/1', { signedIn: true })
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Add to cart')
    await headerCart(1)
    cleanup() // closes the page; the server still has the cart
    openAt('/cart')
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    await headerCart(1)
  })

  it('waits for the server before deciding who is signed in (no early redirect on /account)', async () => {
    const router = renderAt('/account', { signedIn: true })
    await screen.findByRole('heading', { name: 'Hello, Asha' })
    expect(router.state.location.pathname).toBe('/account')
  })

  it('shows a clear message and keeps the cart when the server refuses a change', async () => {
    renderAt('/product/1', { signedIn: true })
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    server.failNext('POST', /^\/cart\/items$/, 500, 'SERVER_ERROR', 'Something went wrong. Please try again.')
    click('Add to cart')
    expect((await screen.findByRole('alert')).textContent).toBe('Something went wrong. Please try again.')
    await headerCart(0)
    expect(screen.getByRole('status').textContent).not.toContain('Added')
  })

  it('tells the user when the server cannot be reached, and browsing still works', async () => {
    server = installFakeApi({})
    server.world.offline = true
    openAt('/')
    expect((await screen.findByRole('alert')).textContent).toContain('can’t reach the server')
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0) // products are still shown
  })

  it('signs the user out locally when the session has expired', async () => {
    renderAt('/product/1', { signedIn: true })
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    await screen.findByText('Hello, Asha')
    server.failNext('POST', /^\/cart\/items$/, 401, 'UNAUTHENTICATED', 'Please sign in.')
    click('Add to cart')
    expect((await screen.findByRole('alert')).textContent).toContain('session has expired')
    expect(screen.getByText('Hello, sign in')).toBeTruthy()
  })
})

describe('accounts and checkout', () => {
  it('sends a signed-out visitor from checkout to Sign in', async () => {
    const router = renderAt('/checkout')
    await screen.findByRole('heading', { name: 'Sign in' })
    expect(router.state.location.pathname).toBe('/login')
  })

  it('checks the sign-in form and shows the server’s message for a wrong password', async () => {
    renderAt('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    click('Sign in')
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual(['Enter a valid email address.', 'Password must be at least 8 characters.'])

    fill('Email', 'nobody@example.com')
    fill('Password', 'longenough1')
    click('Sign in')
    expect((await screen.findByRole('alert')).textContent).toBe('Incorrect email or password.')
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
    expect(server.world.calls).not.toContain('POST /auth/register')

    fill('Re-enter password', 'longenough1')
    click('Create your account')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByText('Hello, Asha')).toBeTruthy()

    router.navigate('/account')
    await screen.findByRole('heading', { name: 'Hello, Asha' })
    click('Sign out')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByText('Hello, sign in')).toBeTruthy()

    router.navigate('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    fill('Email', 'asha@example.com')
    fill('Password', 'longenough1')
    click('Sign in')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByText('Hello, Asha')).toBeTruthy()
  })

  it('refuses to register the same email twice', async () => {
    renderAt('/register', { signedIn: false })
    server.world.users.push({ id: 'x', name: 'Asha', email: 'asha@example.com', password: 'longenough1' })
    await screen.findByRole('heading', { name: 'Create account' })
    fill('Your name', 'Other')
    fill('Email', 'ASHA@example.com')
    fill(/^Password/, 'longenough1')
    fill('Re-enter password', 'longenough1')
    click('Create your account')
    expect((await screen.findByRole('alert')).textContent).toContain('already exists')
  })

  const fillAddress = () => {
    fill('Full name', 'Asha Rao')
    fill('Mobile number', '9876543210')
    fill('Pincode', '201309')
    fill('Flat, house no., street', '12 Park Road')
    fill('Town / City', 'Noida')
    fill('State', 'Uttar Pradesh')
  }

  it('applies a promo code at checkout, takes it off the total and shows it on the order', async () => {
    renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 2 }] }) // 1018 after the product coupon
    await screen.findByRole('heading', { name: 'Checkout' })
    fireEvent.change(screen.getByLabelText('Promo code'), { target: { value: ' welcome10 ' } })
    click('Apply')
    expect(await screen.findByText('−₹101')).toBeTruthy() // 10% of 1018
    expect(screen.getByText('Total: ₹917')).toBeTruthy()
    fillAddress()
    click('Place your order')
    await screen.findByRole('heading', { name: /^Order # OD/ })
    expect(screen.getByText('Promo code WELCOME10:')).toBeTruthy()
    expect(screen.getByText('₹917')).toBeTruthy()
  })

  it('explains why a promo code was refused and lets the shopper remove an applied one', async () => {
    renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 2 }] })
    await screen.findByRole('heading', { name: 'Checkout' })
    fireEvent.change(screen.getByLabelText('Promo code'), { target: { value: 'NOPE' } })
    click('Apply')
    expect((await screen.findByRole('alert')).textContent).toBe('This code is not valid.')
    fireEvent.change(screen.getByLabelText('Promo code'), { target: { value: 'WELCOME10' } })
    click('Apply')
    await screen.findByText('−₹101')
    click('Remove')
    expect(screen.getByText('Total: ₹1,018')).toBeTruthy()
  })

  it('shows the promo codes on the Coupons page', async () => {
    renderAt('/coupons')
    expect((await screen.findByRole('region', { name: 'Promo codes' })).textContent).toContain('WELCOME10')
  })

  it('disables the Amazon Pay balance option when it does not cover the total', async () => {
    renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 2 }], balance: 500 }) // total 1018
    await screen.findByRole('heading', { name: 'Checkout' })
    const radio = screen.getByRole('radio', { name: /Amazon Pay balance/ })
    expect(radio.disabled).toBe(true)
    expect(screen.getByText(/not enough for this order/)).toBeTruthy()
  })

  it('pays from the Amazon Pay balance, then a cancel refunds it', async () => {
    const router = renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 2 }], balance: 5000 })
    await screen.findByRole('heading', { name: 'Checkout' })
    fireEvent.click(screen.getByRole('radio', { name: /Amazon Pay balance/ }))
    fillAddress()
    click('Place your order')
    const orderId = (await screen.findByRole('heading', { name: /^Order # OD/ })).textContent.replace('Order # ', '')
    expect(screen.getAllByText('Amazon Pay balance').length).toBeGreaterThan(0)
    router.navigate('/amazon-pay')
    expect((await screen.findByLabelText('Amazon Pay balance')).textContent).toContain('₹3,982') // 5000 - 1018
    expect(screen.getByRole('list', { name: 'Statement' }).textContent).toContain('Order payment')

    router.navigate(`/orders/${orderId}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel order' }))
    click('Yes, cancel order')
    await screen.findByText(/Cancelled/)
    router.navigate('/amazon-pay')
    await waitFor(() => expect(screen.getByLabelText('Amazon Pay balance').textContent).toContain('₹5,000'))
    expect(screen.getByRole('list', { name: 'Statement' }).textContent).toContain('Refund')
  })

  it('adds money to the wallet and shows the server’s message when the amount is refused', async () => {
    renderAt('/amazon-pay', { signedIn: true })
    await screen.findByLabelText('Amazon Pay balance')
    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: 'abc' } })
    click('Add money')
    expect((await screen.findByRole('alert')).textContent).toBe('Enter a whole number of rupees.')
    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '20000' } })
    click('Add money')
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('You can add at most ₹10,000 at a time.'))
    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '2500' } })
    click('Add money')
    await waitFor(() => expect(screen.getByLabelText('Amazon Pay balance').textContent).toContain('₹2,500'))
    expect(screen.getByRole('list', { name: 'Statement' }).textContent).toContain('Money added')
  })

  it('asks a signed-out visitor to sign in to use the wallet', async () => {
    renderAt('/amazon-pay')
    expect(within(await screen.findByLabelText('Amazon Pay balance')).getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/login')
    expect(screen.queryByRole('button', { name: 'Add money' })).toBeNull()
  })

  it('places an order: validates the address, empties the cart, and lists the order', async () => {
    const router = renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 2 }] })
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
    expect(server.world.calls).not.toContain('POST /orders')

    fill('Mobile number', '9876543210')
    click('Place your order')
    await screen.findByRole('heading', { name: /^Order # OD/ })
    expect(screen.getByRole('status').textContent).toContain('Order placed')
    expect(screen.getByText('Cash on Delivery')).toBeTruthy()
    expect(screen.getByText('₹1,018')).toBeTruthy() // 2 x 509 (599 less the 15% coupon)
    await headerCart(0)

    router.navigate('/orders')
    await screen.findByRole('heading', { name: 'Your Orders' })
    expect(screen.getByText(/Order #/)).toBeTruthy()
  })

  it('shows the server’s reason when an order is refused, and keeps the form', async () => {
    renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 1 }] })
    await screen.findByRole('heading', { name: 'Checkout' })
    for (const [label, value] of [['Full name', 'Asha Rao'], ['Mobile number', '9876543210'], ['Pincode', '201309'], ['Flat, house no., street', '12 Park Road'], ['Town / City', 'Noida'], ['State', 'Uttar Pradesh']]) fill(label, value)
    server.failNext('POST', /^\/orders$/, 409, 'OUT_OF_STOCK', 'An item in your cart is no longer available in that quantity.')
    click('Place your order')
    expect((await screen.findByRole('alert')).textContent).toContain('no longer available')
    expect(screen.getByRole('heading', { name: 'Checkout' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Place your order' }).disabled).toBe(false) // the user can try again
  })

  it('shows "Order not found" for an order that is not in this user’s list', async () => {
    renderAt('/orders/ODX1', { signedIn: true })
    expect(await screen.findByRole('heading', { name: 'Order not found' })).toBeTruthy()
  })
})

describe('wish list and navigation', () => {
  it('saves a product to the wish list and shows it there', async () => {
    renderAt('/product/3', { signedIn: true })
    await screen.findByRole('heading', { name: 'Faux Leather Backpack' })
    click('♡ Add to Wish List')
    fireEvent.click(await screen.findByRole('link', { name: 'View your Wish List' })) // appears once the server has saved it
    await screen.findByRole('heading', { name: 'Your Wish List' })
    expect(screen.getAllByRole('link', { name: 'Faux Leather Backpack' }).length).toBeGreaterThan(0)
    click('Remove from list')
    expect(await screen.findByRole('heading', { name: 'Your Wish List is empty' })).toBeTruthy()
  })

  it('asks a signed-out visitor to sign in before using the wish list', async () => {
    const router = renderAt('/product/3')
    await screen.findByRole('heading', { name: 'Faux Leather Backpack' })
    click('♡ Add to Wish List')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('opens real listings from the navigation bar and handles unknown or empty sections', async () => {
    renderAt('/c/deals')
    await screen.findByRole('heading', { name: 'Today’s Deals' })
    expect(screen.getAllByRole('article').length).toBe(products.length)
    cleanup()

    const router = renderAt('/c/coupons')
    expect(await screen.findByRole('heading', { name: 'Coupons' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/coupons')
    cleanup()

    renderAt('/c/<script>')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy()
  })

  it('shows the cart sidebar on shopping pages, but not on cart, checkout or sign-in pages', async () => {
    const withCart = { signedIn: true, cart: [{ productId: 15, qty: 1 }] }
    for (const path of ['/', '/c/mobiles', '/search']) {
      renderAt(path, withCart)
      expect(await screen.findByRole('complementary', { name: 'Your cart' })).toBeTruthy()
      cleanup()
    }
    for (const path of ['/cart', '/checkout']) {
      renderAt(path, withCart)
      await screen.findByRole('heading', { level: 1 })
      expect(screen.queryByRole('complementary', { name: 'Your cart' })).toBeNull()
      cleanup()
    }
  })

  it('has no Gift Cards or Prime tab, and the Mobiles page lists smartphones', async () => {
    renderAt('/c/mobiles')
    await screen.findByRole('heading', { name: 'Mobiles' })
    expect(screen.queryByRole('link', { name: 'Gift Cards' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Prime' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'iPhone 13 Pro' }).length).toBeGreaterThan(0)
  })

  it('shows the Grocery page with the category tree and working filters, and ignores an unknown category', async () => {
    const groceries = products.filter((p) => p.category === 'Groceries')
    const dairy = groceries.filter((p) => p.subcategory === 'dairy-eggs')
    const router = renderAt('/grocery')
    await screen.findByRole('heading', { name: 'Grocery & Gourmet Foods', level: 1 })
    expect(screen.getByRole('heading', { name: 'Shop by category' })).toBeTruthy()

    click('Dairy, Eggs & Plant-Based Alternatives', 'link')
    await waitFor(() => expect(router.state.location.search).toBe('?type=dairy-eggs'))
    expect(screen.getAllByRole('article')).toHaveLength(dairy.length)
    expect(screen.getAllByRole('link', { name: 'Milk' }).length).toBeGreaterThan(0)

    click('Under ₹100', 'radio')
    const cheap = dairy.filter((p) => p.price <= 99)
    await waitFor(() => expect(screen.queryAllByRole('article')).toHaveLength(cheap.length))
    cleanup()

    renderAt('/grocery?type=<script>')
    await screen.findByRole('heading', { name: 'Shop by category' })
  })

  it('sends the old /c/grocery link to the Grocery page', async () => {
    const router = renderAt('/c/grocery')
    await waitFor(() => expect(router.state.location.pathname).toBe('/grocery'))
  })

  it('lets a signed-out visitor add a grocery item to the cart', async () => {
    const milk = products.find((p) => p.title === 'Milk')
    renderAt(`/product/${milk.id}`)
    await screen.findByRole('heading', { name: 'Milk' })
    click('Add to cart')
    await headerCart(1)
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
  it('sends a signed-out visitor to sign in', async () => {
    const router = renderAt('/product/1')
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    click('Write a product review')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('validates, saves and shows a signed-in user’s review, replacing an older one', async () => {
    renderAt('/product/1', { signedIn: true })
    await screen.findByRole('heading', { name: 'Apple AirPods Max' })
    await screen.findByText('Hello, Asha')
    click('Write a product review')
    click('Submit review')
    expect(screen.getAllByRole('alert').length).toBe(3)
    expect(server.world.calls).not.toContain('PUT /products/1/reviews')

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

  it('shows the server’s message when saving a review fails, and keeps what was typed', async () => {
    renderAt('/product/1', { signedIn: true })
    await screen.findByText('Hello, Asha')
    click('Write a product review')
    fill('Rating (1-5)', '5')
    fill('Headline', 'Great sound')
    fireEvent.change(screen.getByLabelText('Your review'), { target: { value: 'Loved every minute of it' } })
    server.failNext('PUT', /reviews$/, 400, 'INVALID_INPUT', 'Some fields are invalid.', [{ field: 'headline', message: 'Add a headline (at least 3 characters).' }])
    click('Submit review')
    expect((await screen.findByRole('alert')).textContent).toContain('Add a headline')
    expect(screen.getByLabelText('Your review').value).toBe('Loved every minute of it')
  })

  it('says so when other customers’ reviews cannot be loaded', async () => {
    server = installFakeApi({})
    server.failNext('GET', /reviews$/, 500, 'SERVER_ERROR', 'x')
    openAt('/product/1')
    expect(await screen.findByText(/could not be loaded/)).toBeTruthy()
  })
})

describe('Amazon Pay and Customer Service', () => {
  it('links both pages from the navigation bar', async () => {
    renderAt('/')
    expect((await screen.findByRole('link', { name: 'Amazon Pay' })).getAttribute('href')).toBe('/amazon-pay')
    expect(screen.getByRole('link', { name: 'Customer Service' }).getAttribute('href')).toBe('/customer-service')
  })

  it('shows the Amazon Pay hub and says plainly that a service is not available', async () => {
    renderAt('/amazon-pay')
    expect(await screen.findByRole('heading', { level: 1, name: 'Amazon Pay' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Bill Payments' })).toBeTruthy()
    expect(screen.getByText('₹0')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
    click('Flights')
    expect(screen.getByRole('status').textContent).toBe('Flights isn’t available in the demo yet.')
  })

  it('greets the user, lists their orders with Load more, and filters help topics', async () => {
    renderAt('/customer-service', { signedIn: true, orders: [1, 2, 3, 4, 5].map(anOrder) })
    expect(await screen.findByRole('heading', { name: 'Hi, Asha' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Track your package' }).getAttribute('href')).toBe('/orders/OD1')
    // one tile in "Get help with your order" plus the first four in the Orders tab
    expect(screen.getAllByRole('link', { name: /Ordered on/ })).toHaveLength(5)
    click('Load more ›')
    expect(screen.getAllByRole('link', { name: /Ordered on/ })).toHaveLength(6)
    expect(screen.queryByRole('button', { name: 'Load more ›' })).toBeNull()

    click('Subscriptions', 'tab')
    expect(screen.getByText('Nothing here yet.')).toBeTruthy()

    expect(document.querySelectorAll('details')).toHaveLength(8)
    fill('Search our help content', 'refund')
    expect(document.querySelectorAll('details')).toHaveLength(1)
    expect(screen.getByText(/nothing to refund/)).toBeTruthy()
    fill('Search our help content', 'zzz')
    expect(screen.getByText(/No help topics match “zzz”/)).toBeTruthy()
  })

  it('asks a signed-out visitor to sign in to see orders', async () => {
    renderAt('/customer-service')
    expect(await screen.findByRole('heading', { name: 'Hi, there' })).toBeTruthy()
    expect(within(screen.getByRole('main')).getAllByRole('link', { name: 'Sign in' })).toHaveLength(2)
  })
})

describe('Coupons page', () => {
  it('lists products with a coupon price and links from the navigation bar', async () => {
    renderAt('/')
    expect((await screen.findByRole('link', { name: 'Coupons' })).getAttribute('href')).toBe('/coupons')
    cleanup()

    renderAt('/coupons')
    expect(await screen.findByRole('heading', { level: 1, name: 'Coupons' })).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(couponList.length)
    expect(screen.getAllByText(/with \d+% coupon/)).toHaveLength(couponList.length)
    expect(screen.getByRole('status').textContent).toBe(`${couponList.length} results`)
  })

  it('narrows results with department, reviews and sliders, and clears the filters', async () => {
    renderAt('/coupons')
    await screen.findByRole('heading', { level: 1, name: 'Coupons' })
    const count = () => screen.getByRole('status').textContent

    fireEvent.click(screen.getByRole('radio', { name: 'Smartphones' }))
    const smartphones = couponList.filter((p) => p.category === 'Smartphones').length
    expect(count()).toBe(`${smartphones} ${smartphones === 1 ? 'result' : 'results'}`)
    expect(screen.getByText('Smartphones', { selector: '.chip' })).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Minimum discount'), { target: { value: '100' } })
    expect(count()).toBe('0 results')
    expect(screen.getByText('No coupons match these filters.')).toBeTruthy()

    click('Clear Filters')
    expect(count()).toBe(`${couponList.length} results`)
    expect(screen.queryByText('Filtered by')).toBeNull()

    fireEvent.change(screen.getByLabelText('Maximum price'), { target: { value: '100' } })
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('article').length).toBeLessThan(couponList.length)
  })

  it('shows the filter groups that are not connected to data as disabled', async () => {
    renderAt('/coupons')
    await screen.findByRole('heading', { level: 1, name: 'Coupons' })
    expect(screen.getByText('Recipient')).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Diwali' }).disabled).toBe(true)
    expect(screen.getByText(/not connected to products in the demo/)).toBeTruthy()
  })

  it('says on the product page that the coupon is applied at checkout', async () => {
    renderAt('/product/1')
    expect(await screen.findByText(/5% off is applied at checkout. You pay ₹56,905/)).toBeTruthy()
  })

  it('charges the coupon price in the cart and at checkout', async () => {
    renderAt('/cart', { signedIn: true, cart: [{ productId: 1, qty: 2 }] })
    expect(await screen.findByText('5% coupon applied')).toBeTruthy()
    expect(screen.getAllByText(/Subtotal \(2 items\)/)[0].textContent).toContain('1,13,810')
    cleanup()

    renderAt('/checkout', { signedIn: true, cart: [{ productId: 1, qty: 2 }] })
    expect((await screen.findByText(/^Total:/)).textContent).toContain('1,13,810')
  })

  it('stops showing a coupon once the shopper has used it', async () => {
    const used = [{ id: 'OD1', date: '2026-12-01T10:00:00.000Z', payment: 'cod', address: {}, items: [{ id: 1, title: 'Apple AirPods Max', qty: 1, price: 56905, couponPercent: 5 }] }]
    renderAt('/cart', { signedIn: true, cart: [{ productId: 1, qty: 1 }], orders: used })
    await screen.findByRole('heading', { name: 'Shopping Cart' })
    expect(screen.queryByText('5% coupon applied')).toBeNull()
    expect(screen.getAllByText('₹59,900').length).toBeGreaterThan(0)
    cleanup()

    renderAt('/product/1', { signedIn: true, orders: used })
    expect(await screen.findByText(/already used this product’s coupon/)).toBeTruthy()
  })
})

const work = { fullName: 'Asha Work', phone: '9876543210', pincode: '201309', line1: 'Sector 62, Tower B', city: 'Noida', state: 'Uttar Pradesh' }

describe('account menu, account page and addresses', () => {
  it('shows a menu with Buy it again, lists and account links, and can add an item or sign out', async () => {
    renderAt('/', { signedIn: true, orders: [anOrder(1)] })
    const menu = await screen.findByLabelText('Account menu')
    expect(within(menu).getByRole('link', { name: 'Shopping List' }).getAttribute('href')).toBe('/wishlist')
    expect(within(menu).getByRole('link', { name: 'Your Addresses' }).getAttribute('href')).toBe('/addresses')
    expect(within(menu).getByRole('heading', { name: 'Buy it again' })).toBeTruthy()
    fireEvent.click(within(menu).getByRole('button', { name: 'Add Lunch Box to cart' }))
    await headerCart(1)
    fireEvent.click(within(menu).getByRole('button', { name: 'Sign Out' }))
    await waitFor(() => expect(within(screen.getByLabelText('Account menu')).getByRole('link', { name: 'Sign in' })).toBeTruthy())
  })

  it('shows a sign-in menu to a visitor', async () => {
    renderAt('/')
    const menu = await screen.findByLabelText('Account menu')
    expect(within(menu).getByRole('link', { name: 'Start here.' }).getAttribute('href')).toBe('/register')
    expect(within(menu).queryByRole('heading', { name: 'Buy it again' })).toBeNull()
  })

  it('shows the account page with orders, the shopping list and the default address', async () => {
    renderAt('/account', { signedIn: true, orders: [anOrder(1), anOrder(2)], wishlist: [15], addresses: [address] })
    await screen.findByRole('heading', { name: 'Hello, Asha' })
    const page = within(screen.getByRole('main'))
    expect(page.getByRole('link', { name: 'Order OD1, 1 item' }).getAttribute('href')).toBe('/orders/OD1')
    expect(page.getByRole('link', { name: /Shopping List/ }).getAttribute('href')).toBe('/wishlist')
    expect(page.getByText('Default address')).toBeTruthy()
    expect(page.getByRole('link', { name: 'Customer Service' }).getAttribute('href')).toBe('/customer-service')
  })

  it('shows the default address under Deliver to, and lets the shopper choose another', async () => {
    renderAt('/', { signedIn: true, addresses: [address, work] })
    const deliver = await screen.findByRole('button', { name: /Deliver to Asha/ })
    expect(deliver.textContent).toContain('Delhi 110001')
    fireEvent.click(deliver)
    const dialog = screen.getByRole('dialog', { name: 'Choose your location' })
    expect(within(dialog).getByRole('button', { name: /1 Main Road/ }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(dialog).getByRole('button', { name: /Sector 62/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('button', { name: /Deliver to Asha/ }).textContent).toContain('Noida 201309')
  })

  it('accepts a valid pincode, refuses a bad one, and closes with Escape', async () => {
    renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: /Deliver to/ }))
    fill('Pincode', '12')
    click('Apply')
    expect(screen.getByRole('alert').textContent).toBe('Enter a valid 6-digit pincode.')
    fill('Pincode', '560001')
    click('Apply')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /Deliver to/ }).textContent).toContain('560001')
    fireEvent.click(screen.getByRole('button', { name: /Deliver to/ }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('adds, defaults and removes saved addresses on the addresses page', async () => {
    renderAt('/addresses', { signedIn: true, addresses: [address] })
    await screen.findByRole('heading', { name: 'Your Addresses' })
    click('Add address')
    expect(screen.getAllByRole('alert').length).toBe(6)
    expect(server.world.calls).not.toContain('POST /addresses')

    for (const [label, key] of [['Full name', 'fullName'], ['Mobile number', 'phone'], ['Pincode', 'pincode'], ['Flat, house no., street', 'line1'], ['Town / City', 'city'], ['State', 'state']]) fill(label, work[key])
    click('Add address')
    await screen.findByRole('button', { name: 'Remove Sector 62, Tower B' })

    click('Set Sector 62, Tower B as default')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Set Sector 62, Tower B as default' })).toBeNull())
    click('Remove 1 Main Road')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove 1 Main Road' })).toBeNull())
  })

  it('fills the checkout address from the default saved address', async () => {
    renderAt('/checkout', { signedIn: true, cart: [{ productId: 15, qty: 1 }], addresses: [work] })
    await screen.findByRole('heading', { name: 'Checkout' })
    expect(screen.getByLabelText('Town / City').value).toBe('Noida')
    expect(screen.getByLabelText('Pincode').value).toBe('201309')
  })

  it('asks a signed-out visitor to sign in before managing addresses', async () => {
    const router = renderAt('/addresses')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })
})

describe('All menu and closable cart panel', () => {
  it('opens the All menu with the shopper\'s name, expands categories, and closes on a link, Escape and the X', async () => {
    const router = renderAt('/', { signedIn: true })
    fireEvent.click(await screen.findByRole('button', { name: /All/ }))
    const drawer = screen.getByRole('dialog', { name: 'Browse menu' })
    expect(within(drawer).getByText(/Hello, Asha/)).toBeTruthy()
    for (const heading of ['Trending', 'Shop by Category', 'Programs & Features', 'Help & Settings']) expect(within(drawer).getByRole('heading', { name: heading })).toBeTruthy()
    const shown = () => within(within(drawer).getByRole('region', { name: 'Shop by Category' })).getAllByRole('link').length
    expect(shown()).toBe(5)
    fireEvent.click(within(drawer).getByRole('button', { name: 'See all ▾' }))
    expect(shown()).toBeGreaterThan(5)

    fireEvent.click(within(drawer).getByRole('link', { name: 'Coupons' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/coupons'))
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /All/ }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /All/ }))
    click('Close menu')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('offers sign in to a visitor and sign out to a shopper from the All menu', async () => {
    renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: /All/ }))
    expect(within(screen.getByRole('dialog')).getAllByRole('link', { name: /sign in/i }).length).toBeGreaterThan(0)
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: 'Sign Out' })).toBeNull()
    cleanup()

    renderAt('/', { signedIn: true })
    fireEvent.click(await screen.findByRole('button', { name: /All/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign Out' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByText('Hello, sign in')).toBeTruthy()
  })

  it('closes the cart panel, shows a small cart tab, keeps it closed on other pages, and reopens it', async () => {
    renderAt('/', { signedIn: true, cart: [{ productId: 15, qty: 1 }] })
    expect(await screen.findByRole('complementary', { name: 'Your cart' })).toBeTruthy()
    click('Close cart panel')
    expect(screen.queryByRole('complementary', { name: 'Your cart' })).toBeNull()
    fireEvent.click(screen.getAllByRole('link', { name: 'Today’s Deals' })[0])
    await screen.findByRole('heading', { name: 'Today’s Deals' })
    expect(screen.queryByRole('complementary', { name: 'Your cart' })).toBeNull()
    click('Show cart, 1 items')
    expect(screen.getByRole('complementary', { name: 'Your cart' })).toBeTruthy()
  })
})

describe('search sorting and filters', () => {
  const first = () => screen.getAllByRole('article')[0].textContent
  const sortBy = (value) => fireEvent.change(screen.getByLabelText('Sort by'), { target: { value } })

  it('sorts by price and by rating', async () => {
    renderAt('/search')
    await screen.findByRole('heading', { name: `${products.length} products` })
    sortBy('price-asc')
    const cheapest = [...products].sort((a, b) => a.price - b.price)[0]
    expect(first()).toContain(cheapest.title)
    sortBy('price-desc')
    expect(first()).toContain([...products].sort((a, b) => b.price - a.price)[0].title)
    sortBy('rating')
    expect(first()).toContain([...products].sort((a, b) => b.rating - a.rating)[0].title)
  })

  it('filters by department, reviews, price and coupons, shows an empty message, and clears', async () => {
    renderAt('/search')
    await screen.findByRole('heading', { name: `${products.length} products` })
    click('Laptops', 'radio')
    const laptops = products.filter((p) => p.category === 'Laptops')
    expect(screen.getAllByRole('article')).toHaveLength(laptops.length)
    expect(screen.getByRole('heading', { name: `${laptops.length} products` })).toBeTruthy()

    click('Under ₹100', 'radio')
    expect(screen.getByRole('status').textContent).toBe('No products match these filters.')
    click('Clear filters')
    expect(screen.getAllByRole('article')).toHaveLength(products.length)

    click('4 Stars & Up', 'radio')
    expect(screen.getAllByRole('article')).toHaveLength(products.filter((p) => p.rating >= 4).length)
  })

  it('starts fresh for a new search and says when nothing matches the words', async () => {
    const router = renderAt('/search?q=laptop')
    await screen.findByRole('heading', { name: /results? for “laptop”/ })
    sortBy('price-desc')
    router.navigate('/search?q=watch')
    await screen.findByRole('heading', { name: /for “watch”/ })
    expect(screen.getByLabelText('Sort by').value).toBe('featured')
    router.navigate('/search?q=zzzz')
    expect(await screen.findByRole('heading', { name: 'No results found' })).toBeTruthy()
  })
})

describe('order cancellation and verified reviews', () => {
  const boughtAirPods = { id: 'OD7', date: '2026-12-01T10:00:00.000Z', payment: 'cod', status: 'placed', address, items: [{ id: 1, qty: 1, price: 56905, couponPercent: 5 }] }

  it('cancels an order after a confirmation, marks it cancelled, and frees its coupon', async () => {
    renderAt('/orders/OD7', { signedIn: true, orders: [boughtAirPods] })
    await screen.findByRole('heading', { name: /Order # OD7/ })
    click('Cancel order')
    expect(server.world.calls).not.toContain('POST /orders/OD7/cancel') // asks first
    click('Keep order')
    expect(screen.queryByRole('group', { name: 'Confirm cancel' })).toBeNull()
    click('Cancel order')
    click('Yes, cancel order')
    expect(await screen.findByText('Cancelled')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull()
    cleanup()

    renderAt('/product/1', { signedIn: true, orders: [{ ...boughtAirPods, status: 'cancelled' }] })
    expect(await screen.findByText(/5% off is applied at checkout/)).toBeTruthy() // not "already used"
  })

  it('shows Cancelled in the order list and shows the server\'s message if cancelling fails', async () => {
    renderAt('/orders', { signedIn: true, orders: [{ ...boughtAirPods, status: 'cancelled' }] })
    await screen.findByRole('heading', { name: 'Your Orders' })
    expect(screen.getByText('Cancelled')).toBeTruthy()
    cleanup()

    renderAt('/orders/OD7', { signedIn: true, orders: [boughtAirPods] })
    await screen.findByRole('heading', { name: /Order # OD7/ })
    server.failNext('POST', /cancel$/, 404, 'NOT_FOUND', 'Order not found.')
    click('Cancel order')
    click('Yes, cancel order')
    expect((await screen.findByRole('alert')).textContent).toBe('Order not found.')
    expect(screen.queryByText('Cancelled')).toBeNull()
  })

  it('marks only real reviews from buyers as Verified Purchase, never the generated samples', async () => {
    renderAt('/product/1', { signedIn: true, orders: [boughtAirPods] })
    await screen.findByText('Hello, Asha')
    expect(screen.queryByText('Verified Purchase')).toBeNull() // generated samples are not purchases
    click('Write a product review')
    fill('Rating (1-5)', '5')
    fill('Headline', 'Great sound')
    fireEvent.change(screen.getByLabelText('Your review'), { target: { value: 'Loved every minute of it' } })
    click('Submit review')
    await screen.findByText('Great sound')
    expect(screen.getAllByText('Verified Purchase')).toHaveLength(1)
    cleanup()

    renderAt('/product/2', { signedIn: true })
    await screen.findByText('Hello, Asha')
    click('Write a product review')
    fill('Rating (1-5)', '4')
    fill('Headline', 'Fine watch')
    fireEvent.change(screen.getByLabelText('Your review'), { target: { value: 'Does what it says well' } })
    click('Submit review')
    await screen.findByText('Fine watch')
    expect(screen.queryByText('Verified Purchase')).toBeNull()
  })
})

describe('filter panel on small screens', () => {
  it('has a Show filters button that toggles the panel, on search, grocery and coupons', async () => {
    for (const path of ['/search', '/grocery', '/coupons']) {
      renderAt(path)
      const toggle = await screen.findByRole('button', { name: 'Show filters' })
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      fireEvent.click(toggle)
      expect(screen.getByRole('button', { name: 'Hide filters' }).getAttribute('aria-expanded')).toBe('true')
      expect(screen.getByRole('complementary', { name: 'Filters' }).className).toContain('open')
      cleanup()
    }
  })
})

describe('catalogue from the API', () => {
  const calls = () => server.world.calls.filter((c) => c === 'GET /products').length

  it('shows the server\'s products, prices and stock instead of the bundled copy', async () => {
    renderAt('/product/1', { catalogue: products.map((p) => (p.id === 1 ? { ...p, title: 'Server AirPods', price: 50000, stock: 2 } : p)) })
    expect(await screen.findByRole('heading', { name: 'Server AirPods' })).toBeTruthy()
    expect(screen.getAllByText('₹50,000').length).toBeGreaterThan(0)
  })

  it('keeps the bundled catalogue when the server fails or sends nonsense', async () => {
    server = installFakeApi({})
    server.failNext('GET', /^\/products$/, 500, 'SERVER_ERROR', 'Something went wrong.')
    openAt('/product/1')
    expect(await screen.findByRole('heading', { name: 'Apple AirPods Max' })).toBeTruthy()
    cleanup()

    renderAt('/product/1', { catalogue: [{ id: 'x' }] })
    expect(await screen.findByRole('heading', { name: 'Apple AirPods Max' })).toBeTruthy()
    expect(calls()).toBe(1)
  })

  it('loads the catalogue again after an order is cancelled, because stock changed', async () => {
    renderAt('/orders/OD7', { signedIn: true, orders: [{ id: 'OD7', date: '2026-12-01T10:00:00.000Z', payment: 'cod', status: 'placed', address, items: [{ id: 1, qty: 1, price: 56905, couponPercent: 5 }] }] })
    await screen.findByRole('heading', { name: /Order # OD7/ })
    expect(calls()).toBe(1)
    click('Cancel order')
    click('Yes, cancel order')
    await waitFor(() => expect(calls()).toBe(2))
  })

  it('says so when no coupons are active', async () => {
    renderAt('/coupons', { catalogue: products.map((p) => ({ ...p, coupon: 0 })) })
    expect(await screen.findByRole('heading', { name: 'No coupons right now' })).toBeTruthy()
  })
})
