import { useRef, useState } from 'react';
import { api, day, idOf, money } from '../api.js';
import { Field, Loading, Problem, useAction } from '../parts.jsx';
import { useLoad, useStore } from '../store.jsx';
import { STATUS } from './Orders.jsx';

function ProductForm({ product, onDone }) {
  const { say } = useStore();
  const save = useAction(async (form) => {
    const data = new FormData(form);
    const files = data.getAll('files').filter((file) => file.size > 0);
    data.delete('files');
    const fields = Object.fromEntries(data);
    let body = { ...fields, images: fields.images ? [fields.images] : [] };
    // Keep the other photos when the first one is unchanged
    if (product && fields.images === (product.images?.[0] ?? '')) delete body.images;
    if (files.length) {
      body = new FormData();
      for (const key of ['title', 'description', 'price', 'stock']) body.append(key, fields[key]);
      files.forEach((file) => body.append('images', file));
    }
    await api(product ? `/products/${idOf(product)}` : '/products', { method: product ? 'PUT' : 'POST', body });
    say(product ? 'Product saved' : 'Product added');
    onDone();
  });

  return (
    <form className="product-form" onSubmit={(e) => { e.preventDefault(); save.run(e.target); }}>
      <Field label="Name" name="title" required minLength={2} maxLength={200} defaultValue={product?.title} />
      <div className="pair">
        <Field label="Price in EGP" name="price" type="number" min="0" step="0.01" required defaultValue={product?.price} />
        <Field label="In stock" name="stock" type="number" min="0" step="1" required defaultValue={product?.stock ?? 0} />
      </div>
      <Field label="Description" name="description" rows={4} required maxLength={2000} defaultValue={product?.description} />
      <Field label="Photo link" name="images" type="url" pattern="https?://.*" defaultValue={product?.images?.[0]} />
      <Field label="Or upload photos" name="files" type="file" accept="image/*" multiple hint="Needs Cloudinary to be set up. Up to 10 photos, 5 MB each." />
      {save.error && <p className="error" role="alert">{save.error}</p>}
      <div className="actions">
        <button className="button" disabled={save.busy}>{product ? 'Save product' : 'Add product'}</button>
        <button type="button" className="link" onClick={onDone}>Close</button>
      </div>
    </form>
  );
}

function Products() {
  const { say } = useStore();
  const dialog = useRef(null);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, { product } = existing
  const { data, error, reload } = useLoad(() => api('/products?limit=200'), 'admin-products');
  const remove = useAction(async (product) => {
    await api(`/products/${idOf(product)}`, { method: 'DELETE' });
    say('Product deleted');
    reload();
  });
  const open = (value) => { setEditing(value); dialog.current.showModal(); };

  if (error) return <Problem error={error} retry={reload} />;
  return (
    <section>
      <div className="bar"><h2>Products</h2><button className="button" onClick={() => open({})}>Add product</button></div>
      <dialog ref={dialog} onClose={() => setEditing(null)} aria-label="Product">
        {editing && <ProductForm product={editing.product} onDone={() => { dialog.current.close(); reload(); }} />}
      </dialog>
      {remove.error && <p className="error" role="alert">{remove.error}</p>}
      {!data ? <Loading /> : data.data.length === 0 ? <p>No products yet. Add the first one.</p> : (
        <div className="table"><table>
          <thead><tr><th>Name</th><th className="num">Price</th><th className="num">In stock</th><th><span className="hidden">Actions</span></th></tr></thead>
          <tbody>
            {data.data.map((product) => (
              <tr key={idOf(product)}>
                <td>{product.title}</td><td className="num">{money(product.price)}</td>
                <td className={product.stock <= 5 ? 'num low' : 'num'}>{product.stock}</td>
                <td className="actions">
                  <button className="link" onClick={() => open({ product })} aria-label={`Edit ${product.title}`}>Edit</button>
                  <button className="link danger" disabled={remove.busy} aria-label={`Delete ${product.title}`} onClick={() => window.confirm(`Delete ${product.title}? This cannot be undone.`) && remove.run(product)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </section>
  );
}

function OrdersTable({ onChange }) {
  const { say } = useStore();
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const query = `/orders/admin/all?limit=20&page=${page}${filter && `&status=${filter}`}`;
  const { data, error, reload } = useLoad(() => api(query), query);
  const update = useAction(async (order, status) => {
    await api(`/orders/admin/${order._id}/status`, { method: 'PATCH', body: { status } });
    say(`Order ${order.orderNumber}: ${STATUS[status].toLowerCase()}`);
    reload();
    onChange();
  });
  const pick = (order, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order ${order.orderNumber}? Its items go back into stock.`)) return;
    update.run(order, status);
  };

  if (error) return <Problem error={error} retry={reload} />;
  return (
    <section>
      <div className="bar">
        <h2>Orders</h2>
        <label>Show{' '}
          <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
            <option value="">All</option>
            {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {update.error && <p className="error" role="alert">{update.error}</p>}
      {!data ? <Loading /> : data.orders.length === 0 ? <p>No orders here.</p> : (
        <div className="table"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Deliver to</th><th className="num">Total</th><th>Status</th></tr></thead>
          <tbody>
            {data.orders.map((order) => (
              <tr key={order._id}>
                <td>{order.orderNumber}<small>{day(order.createdAt)}</small></td>
                <td>{order.userName}<small>{order.userEmail}</small></td>
                <td>{[order.shippingAddress?.street, order.shippingAddress?.city].filter(Boolean).join(', ')}</td>
                <td className="num">{money(order.totalAmount)}</td>
                <td>
                  <select aria-label={`Status of ${order.orderNumber}`} value={order.status} disabled={update.busy || order.status === 'cancelled'} onChange={(e) => pick(order, e.target.value)}>
                    {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      {data?.totalPages > 1 && (
        <nav className="pages" aria-label="Order pages">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}

export default function Admin() {
  const { data, reload } = useLoad(() => api('/orders/admin/stats'), 'stats');
  const stats = data?.stats;
  return (
    <div className="admin">
      <h1>Manage shop</h1>
      {stats && <p className="summary">{stats.totalOrders === 0 ? 'No orders so far.' : `${stats.totalOrders} ${stats.totalOrders === 1 ? 'order' : 'orders'} so far, worth ${money(stats.totalRevenue)} without the cancelled ones. ${stats.byStatus.find((s) => s._id === 'pending')?.count ?? 0} waiting to be packed.`}</p>}
      <OrdersTable onChange={reload} />
      <Products />
    </div>
  );
}
