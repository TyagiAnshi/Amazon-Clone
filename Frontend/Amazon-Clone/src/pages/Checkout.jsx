import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Field from '../components/Field'
import Notice from '../components/Notice'
import { couponPrice } from '../data/coupons'
import { PAYMENT_LABELS } from '../data/payments'
import usePageTitle from '../hooks/usePageTitle'
import { formErrors } from '../api/client'
import { cartLines, subtotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { formValues, validate, without } from '../utils/validate'

const fields = [
  { name: 'fullName', label: 'Full name', autoComplete: 'name', maxLength: 80 },
  { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel-national', maxLength: 10, inputMode: 'numeric' },
  { name: 'pincode', label: 'Pincode', autoComplete: 'postal-code', maxLength: 6, inputMode: 'numeric' },
  { name: 'line1', label: 'Flat, house no., street', autoComplete: 'address-line1', maxLength: 150 },
  { name: 'city', label: 'Town / City', autoComplete: 'address-level2', maxLength: 60 },
  { name: 'state', label: 'State', autoComplete: 'address-level1', maxLength: 60 },
]
const PAYMENTS = Object.keys(PAYMENT_LABELS)
const rules = {
  fullName: [(v) => v.length >= 2, 'Enter your full name.'],
  phone: [(v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit mobile number.'],
  pincode: [(v) => /^[1-9]\d{5}$/.test(v), 'Enter a valid 6-digit pincode.'],
  line1: [(v) => v.length >= 5, 'Enter your address (at least 5 characters).'],
  city: [(v) => v.length >= 2, 'Enter your town or city.'],
  state: [(v) => v.length >= 2, 'Enter your state.'],
  payment: [(v) => PAYMENTS.includes(v), 'Choose a payment method.'],
}

export default function Checkout() {
  usePageTitle('Checkout')
  const { state, actions } = useStore()
  const navigate = useNavigate()
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const lines = cartLines(state)

  // while an order is being placed the cart empties; the order page is about to open, so show nothing else
  if (busy && !lines.length) return null
  if (!lines.length) return <Notice title="Your cart is empty" message="Add something to your cart before checking out." cta="Continue shopping" />

  const onSubmit = async (e) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const found = validate(rules, values)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      // only the address and payment choice are sent; the server prices the order from its own cart
      const order = await actions.placeOrder({ payment: values.payment, address: Object.fromEntries(fields.map(({ name }) => [name, values[name]])) })
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } })
    } catch (err) {
      setErrors(formErrors(err))
      setBusy(false)
      await actions.refresh() // the cart may have changed (for example, an item sold out)
    }
  }

  return (
    <main className="checkout">
      <form className="form wide" noValidate onSubmit={onSubmit} onChange={(e) => setErrors((prev) => without(prev, e.target.name))}>
        <h1>Checkout</h1>
        <h2>Delivery address</h2>
        {fields.map(({ name, label, ...input }) => <Field key={name} name={name} label={label} error={errors[name]} required {...input} />)}
        <fieldset>
          <legend>Payment method</legend>
          {Object.entries(PAYMENT_LABELS).map(([key, label]) => (
            <label className="radio" key={key}><input type="radio" name="payment" value={key} defaultChecked={key === 'cod'} /> {label}</label>
          ))}
          <p className="muted">No payment is taken in this demo.</p>
        </fieldset>
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="btn buy" disabled={busy}>Place your order</button>
      </form>
      <aside className="buybox">
        <h2>Order summary</h2>
        {lines.map(({ product, qty }) => <p key={product.id}>{product.title} × {qty}<br /><b>{formatPrice(couponPrice(product) * qty)}</b></p>)}
        <p>Delivery: <b>FREE</b></p>
        <p className="price">Total: {formatPrice(subtotal(lines))}</p>
      </aside>
    </main>
  )
}
