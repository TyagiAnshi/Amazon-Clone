import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Field from '../components/Field'
import Notice from '../components/Notice'
import { addressFields as fields, addressRules } from '../data/addressFields'
import { PAYMENT_LABELS } from '../data/payments'
import usePageTitle from '../hooks/usePageTitle'
import { formErrors } from '../api/client'
import PromoCode from '../components/PromoCode'
import { cartLines, defaultAddress, subtotal } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import { formValues, validate, without } from '../utils/validate'

const PAYMENTS = Object.keys(PAYMENT_LABELS)
const rules = {
  ...addressRules,
  payment: [(v) => PAYMENTS.includes(v), 'Choose a payment method.'],
}

export default function Checkout() {
  usePageTitle('Checkout')
  const { state, actions } = useStore()
  const navigate = useNavigate()
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [payment, setPayment] = useState('cod')
  const [promo, setPromo] = useState(null) // { code, off } once the server has accepted a code
  const lines = cartLines(state)
  const saved = defaultAddress(state) // pre-fills the form; the shopper can still change every field

  const payable = subtotal(lines) - (promo?.off ?? 0)
  const canWallet = state.wallet.balance >= payable // the balance must cover the whole total
  const method = payment === 'wallet' && !canWallet ? 'cod' : payment // falls back if the total grew or the code was removed
  // while an order is being placed the cart empties; the order page is about to open, so show nothing else
  if (busy && !lines.length) return null
  if (!lines.length) return <Notice title="Your cart is empty" message="Add something to your cart before checking out." cta="Continue shopping" />

  const onSubmit = async (e) => {
    e.preventDefault()
    const values = { ...formValues(e.currentTarget), payment: method }
    const found = validate(rules, values)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      // only the address and payment choice are sent; the server prices the order from its own cart
      const order = await actions.placeOrder({ payment: values.payment, ...(promo && { couponCode: promo.code }), address: Object.fromEntries(fields.map(({ name }) => [name, values[name]])) })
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
        <p className="muted">{saved ? 'Filled in from your default address. ' : ''}<Link className="link" to="/addresses">Manage saved addresses</Link></p>
        {fields.map(({ name, label, ...input }) => <Field key={name} name={name} label={label} error={errors[name]} defaultValue={saved?.[name] ?? ''} required {...input} />)}
        <fieldset>
          <legend>Payment method</legend>
          {Object.entries(PAYMENT_LABELS).map(([key, label]) => (
            <label className="radio" key={key}><input type="radio" name="payment" value={key} checked={method === key} disabled={key === 'wallet' && !canWallet} onChange={() => setPayment(key)} /> {label}{key === 'wallet' && <> ({formatPrice(state.wallet.balance)}{!canWallet && ', not enough for this order'})</>}</label>
          ))}
          <p className="muted">Only Amazon Pay balance is charged. Other methods are recorded and no payment is taken in this demo. <Link className="link" to="/amazon-pay">Add money</Link></p>
        </fieldset>
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="btn buy" disabled={busy}>Place your order</button>
      </form>
      <aside className="buybox">
        <h2>Order summary</h2>
        {lines.map(({ product, qty, pay }) => <p key={product.id}>{product.title} × {qty}<br /><b>{formatPrice(pay * qty)}</b></p>)}
        <p>Delivery: <b>FREE</b></p>
        <PromoCode applied={promo} onApply={setPromo} />
        <p className="price">Total: {formatPrice(payable)}</p>
      </aside>
    </main>
  )
}
