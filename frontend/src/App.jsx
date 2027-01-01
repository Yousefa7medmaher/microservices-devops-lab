import { useEffect } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './store.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import SignIn from './pages/SignIn.jsx';
import Cart from './pages/Cart.jsx';
import Orders from './pages/Orders.jsx';
import Account from './pages/Account.jsx';
import Admin from './pages/Admin.jsx';

function Header() {
  const { user, cart } = useStore();
  return (
    <header className="header">
      <Link to="/" className="sign">Dukkan</Link>
      <nav aria-label="Main">
        {user?.role === 'admin' && <NavLink to="/admin">Manage shop</NavLink>}
        {user && <NavLink to="/orders">Orders</NavLink>}
        {user ? <NavLink to="/account">Account</NavLink> : <NavLink to="/sign-in">Sign in</NavLink>}
        <NavLink to="/cart" className="cart-link">
          Cart{cart.totalItems > 0 && <b aria-label={`${cart.totalItems} items`}>{cart.totalItems}</b>}
        </NavLink>
      </nav>
    </header>
  );
}

function Private({ role, children }) {
  const { user } = useStore();
  const location = useLocation();
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { notice } = useStore();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Shop />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/cart" element={<Private><Cart /></Private>} />
          <Route path="/orders" element={<Private><Orders /></Private>} />
          <Route path="/account" element={<Private><Account /></Private>} />
          <Route path="/admin" element={<Private role="admin"><Admin /></Private>} />
          <Route path="*" element={<div className="empty"><h1>Nothing on this shelf</h1><p>This page does not exist.</p><Link className="button" to="/">Go to the shop</Link></div>} />
        </Routes>
      </main>
      <div role="status" aria-live="polite" className="notice-area">
        {notice && <p key={notice.at} className={notice.bad ? 'notice bad' : 'notice'}>{notice.text}</p>}
      </div>
    </>
  );
}
