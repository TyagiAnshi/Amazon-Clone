import { Link } from 'react-router-dom'
import { buyAgain, currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formatPrice } from '../utils/formatPrice'
import Img from './Img'

// "Hello, name / Account & Lists" with the menu that opens on hover or keyboard focus. The link itself still goes to
// the account page, so touch screens and keyboards reach everything in the menu from there too.
export default function AccountMenu() {
  const { state, actions } = useStore()
  const user = currentUser(state)
  const again = user ? buyAgain(state) : []

  return (
    <div className="account-menu">
      <Link className="nav-item" to={user ? '/account' : '/login'}>
        <small>{user ? `Hello, ${user.name.split(' ')[0]}` : 'Hello, sign in'}</small>
        <b>Account & Lists ▾</b>
      </Link>
      <div className="menu" aria-label="Account menu">
        {user ? (
          <>
            {again.length > 0 && (
              <section className="menu-again" aria-label="Buy it again">
                <h3>Buy it again</h3>
                {again.map((p) => (
                  <div key={p.id}>
                    <Link to={`/product/${p.id}`}><Img src={p.image} alt="" /></Link>
                    <div>
                      <Link className="link" to={`/product/${p.id}`}>{p.title}</Link>
                      <b>{formatPrice(p.price)}</b>
                      <button className="btn" onClick={() => actions.add([{ productId: p.id, qty: 1 }])} aria-label={`Add ${p.title} to cart`}>Add to cart</button>
                    </div>
                  </div>
                ))}
              </section>
            )}
            <section aria-label="Your Lists">
              <h3>Your Lists</h3>
              <Link to="/wishlist">Shopping List</Link>
            </section>
            <section aria-label="Your Account">
              <h3>Your Account</h3>
              <Link to="/account">Your Account</Link>
              <Link to="/orders">Your Orders</Link>
              <Link to="/addresses">Your Addresses</Link>
              <Link to="/customer-service">Customer Service</Link>
              <button className="link plain" onClick={actions.signOut}>Sign Out</button>
            </section>
          </>
        ) : (
          <section aria-label="Sign in">
            <Link className="btn" to="/login">Sign in</Link>
            <p>New customer? <Link className="link" to="/register">Start here.</Link></p>
          </section>
        )}
      </div>
    </div>
  )
}
