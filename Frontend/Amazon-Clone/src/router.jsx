import { createBrowserRouter } from 'react-router-dom'
import App from './App'
import Notice from './components/Notice'
import RequireAuth from './components/RequireAuth'
import WaitForSession from './components/WaitForSession'
import Account from './pages/Account'
import Addresses from './pages/Addresses'
import AmazonPay from './pages/AmazonPay'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Collection from './pages/Collection'
import Coupons from './pages/Coupons'
import CustomerService from './pages/CustomerService'
import Grocery from './pages/Grocery'
import Home from './pages/Home'
import Login from './pages/Login'
import OrderDetail from './pages/OrderDetail'
import Orders from './pages/Orders'
import Product from './pages/Product'
import Register from './pages/Register'
import Search from './pages/Search'
import Wishlist from './pages/Wishlist'

export const routes = [
  {
    path: '/',
    element: <App />,
    errorElement: <Notice title="Something went wrong" message="Please refresh the page or go back home." />,
    children: [
      { index: true, element: <Home /> },
      { path: 'product/:id', element: <Product /> },
      { path: 'search', element: <Search /> },
      { path: 'c/:slug', element: <Collection /> },
      { path: 'amazon-pay', element: <AmazonPay /> },
      { path: 'coupons', element: <Coupons /> },
      { path: 'grocery', element: <Grocery /> },
      {
        // these pages depend on who is signed in, so they wait for the server's answer first
        element: <WaitForSession />,
        children: [
          { path: 'cart', element: <Cart /> },
          { path: 'wishlist', element: <Wishlist /> },
          { path: 'login', element: <Login /> },
          { path: 'register', element: <Register /> },
          { path: 'account', element: <Account /> },
          { path: 'customer-service', element: <CustomerService /> },
          {
            element: <RequireAuth />,
            children: [
              { path: 'checkout', element: <Checkout /> },
              { path: 'addresses', element: <Addresses /> },
              { path: 'orders', element: <Orders /> },
              { path: 'orders/:id', element: <OrderDetail /> },
            ],
          },
        ],
      },
      { path: '*', element: <Notice title="Page not found" message="The page you’re looking for doesn’t exist." /> },
    ],
  },
]

export default createBrowserRouter(routes)
