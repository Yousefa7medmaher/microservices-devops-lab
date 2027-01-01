import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, day, money } from '../api.js';
import { Loading, Problem, useAction } from '../parts.jsx';
import { useLoad, useStore } from '../store.jsx';

const STEPS = ['pending', 'processing', 'shipped', 'delivered'];
export const STATUS = { pending: 'Received', processing: 'Being packed', shipped: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };

function Progress({ status }) {
  if (status === 'cancelled') return <p className="status cancelled">Cancelled</p>;
  const at = STEPS.indexOf(status);
  return (
    <ol className="progress">
      {STEPS.map((step, i) => <li key={step} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{STATUS[step]}</li>)}
    </ol>
  );
}

export default function Orders() {
  const { say } = useStore();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(() => api(`/orders/my-orders?page=${page}`), `orders-${page}`);
  const cancel = useAction(async (id) => {
    await api(`/orders/${id}/cancel`, { method: 'PATCH' });
    say('Order cancelled');
    reload();
  });

  if (error) return <Problem error={error} retry={reload} />;
  if (!data) return <Loading />;
  if (data.total === 0) return <div className="empty"><h1>No orders yet</h1><p>Your orders and where they are will show here.</p><Link className="button" to="/">Go to the shop</Link></div>;

  return (
    <div className="orders">
      <h1>Your orders</h1>
      {cancel.error && <p className="error" role="alert">{cancel.error}</p>}
      {data.orders.map((order) => (
        <article className="receipt" key={order._id}>
          <header>
            <h2>{day(order.createdAt)}</h2>
            <span>{order.orderNumber}</span>
          </header>
          <Progress status={order.status} />
          <dl>
            {order.items.map((item) => (
              <div key={item._id}><dt>{item.quantity} × {item.productName}</dt><dd>{money(item.subtotal)}</dd></div>
            ))}
            <div className="total"><dt>Total</dt><dd>{money(order.totalAmount)}</dd></div>
          </dl>
          {order.status === 'pending' && (
            <button className="link danger" disabled={cancel.busy} onClick={() => window.confirm(`Cancel order ${order.orderNumber}?`) && cancel.run(order._id)}>Cancel order</button>
          )}
        </article>
      ))}
      {data.totalPages > 1 && (
        <nav className="pages" aria-label="Pages">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
