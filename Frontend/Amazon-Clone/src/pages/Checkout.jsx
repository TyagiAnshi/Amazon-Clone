import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Field from '../components/Field'
import Notice from '../components/Notice'
import { PAYMENT_LABELS } from '../data/payments'
import usePageTitle from '../hooks/usePageTitle'
import { actions } from '../store/reducer'
import { cartLines, currentUser, subtotal } from '../store/selectors'
import { ADDRESS_FIELDS, PAYMENTS } from '../store/sanitize'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { newOrderId } from '../utils/ids'
import { formValues, validate, without } from '../utils/validate'

const fields = [
  { name: 'fullName', label: 'Full name', autoComplete: 'name', maxLength: 80 },
  { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel-national', maxLength: 10, inputMode: 'numeric' },
  { name: 'pincode', label: 'Pincode', autoComplete: 'postal-code', maxLength: 6, inputMode: 'numeric' },
  { name: 'line1', label: 'Flat, house no., street', autoComplete: 'address-line1', maxLength: 150 },
  { name: 'city', label: 'Town / City', autoComplete: 'address-level2', maxLength: 60 },
  { name: 'state', label: 'State', autoComplete: 'address-level1', maxLength: 60 },
]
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
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [errors, setErrors] = useState({})
  const [placed, setPlaced] = useState(false)
  const lines = cartLines(state)

  if (placed) return null // the order page is about to open
  if (!lines.length) return <Notice title="Your cart is empty" message="Add something to your cart before checking out." cta="Continue shopping" />

  const onSubmit = (e) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const found = validate(rules, values)
    setErrors(found)
    if (Object.keys(found).length) return
    const order = {
      id: newOrderId(),
      email: currentUser(state).email,
      date: new Date().toISOString(),
      items: lines.map(({ product, qty }) => ({ id: product.id, qty, price: product.price })), // price is kept as it was when ordered
      payment: values.payment,
      address: Object.fromEntries(ADDRESS_FIELDS.map((k) => [k, values[k]])),
    }
    setPlaced(true)
    dispatch(actions.placeOrder(order))
    navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } })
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
        <button className="btn buy">Place your order</button>
      </form>
      <aside className="buybox">
        <h2>Order summary</h2>
        {lines.map(({ product, qty }) => <p key={product.id}>{product.title} × {qty}<br /><b>{formatPrice(product.price * qty)}</b></p>)}
        <p>Delivery: <b>FREE</b></p>
        <p className="price">Total: {formatPrice(subtotal(lines))}</p>
      </aside>
    </main>
  )
}
