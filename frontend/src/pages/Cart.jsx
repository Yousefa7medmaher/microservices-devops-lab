import { Link, useNavigate } from 'react-router-dom';
import { api, money } from '../api.js';
import { Field, Picture, Quantity, useAction } from '../parts.jsx';
import { useStore } from '../store.jsx';

export default function Cart() {
  const { cart, changeCart, refreshCart, say } = useStore();
  const navigate = useNavigate();

  const change = useAction((path, method, body) => changeCart(path, { method, body }));
  const order = useAction(async (form) => {
    const { paymentMethod, notes, ...shippingAddress } = Object.fromEntries(new FormData(form));
    await api('/orders/create', { method: 'POST', body: { shippingAddress, paymentMethod, notes } });
    await refreshCart().catch(() => {});
    say('Order placed');
    navigate('/orders');
  });

  if (cart.items.length === 0) {
    return <div className="empty"><h1>Your cart is empty</h1><p>Add something from the shelves and it will wait for you here.</p><Link className="button" to="/">Go to the shop</Link></div>;
  }

  return (
    <div className="checkout">
      <section>
        <h1>Your cart</h1>
        <ul className="lines">
          {cart.items.map((item) => (
            <li key={item.productId}>
              <Picture src={item.productImage} title={item.productName} />
              <div>
                <Link to={`/product/${item.productId}`}>{item.productName}</Link>
                <span>{money(item.price)} each</span>
              </div>
              <Quantity name={item.productName} value={item.quantity} disabled={change.busy} onChange={(quantity) => change.run(`/update/${item.productId}`, 'PUT', { quantity })} />
              <button className="link" disabled={change.busy} onClick={() => change.run(`/remove/${item.productId}`, 'DELETE')} aria-label={`Remove ${item.productName}`}>Remove</button>
            </li>
          ))}
        </ul>
        {change.error && <p className="error" role="alert">{change.error}</p>}
      </section>

      <form className="receipt" onSubmit={(e) => { e.preventDefault(); order.run(e.target); }}>
        <h2>Where should it go?</h2>
        <Field label="Street and building" name="street" required autoComplete="street-address" />
        <Field label="City" name="city" required autoComplete="address-level2" />
        <Field label="Country" name="country" required defaultValue="Egypt" autoComplete="country-name" />
        <Field label="Note for the driver (optional)" name="notes" rows={2} />
        {/* No payment service exists, so the page does not pretend to take cards */}
        <input type="hidden" name="paymentMethod" value="cash" />
        <dl>
          {cart.items.map((item) => (
            <div key={item.productId}><dt>{item.quantity} × {item.productName}</dt><dd>{money(item.price * item.quantity)}</dd></div>
          ))}
          <div className="total"><dt>Total</dt><dd>{money(cart.totalAmount)}</dd></div>
        </dl>
        <p>You pay in cash when it arrives.</p>
        {order.error && <p className="error" role="alert">{order.error}</p>}
        <button className="button wide" disabled={order.busy || change.busy}>{order.busy ? 'Placing order' : 'Place order'}</button>
      </form>
    </div>
  );
}
