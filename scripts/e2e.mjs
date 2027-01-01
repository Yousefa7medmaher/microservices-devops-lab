// Walks through the whole shop over HTTP, the way a customer and an admin would.
// Usage: BASE_URL=http://localhost:8080 ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/e2e.mjs
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
assert.ok(ADMIN_EMAIL && ADMIN_PASSWORD, 'Set ADMIN_EMAIL and ADMIN_PASSWORD');

async function api(method, path, { token, body, expect = 200 } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  assert.equal(res.status, expect, `${method} ${path} gave ${res.status}, expected ${expect}: ${text.slice(0, 300)}`);
  return text.startsWith('{') ? JSON.parse(text) : text;
}
const step = (name) => console.log(`✓ ${name}`);
const stockOf = async (id) => (await api('GET', `/api/products/${id}`)).data.stock;

const email = `e2e-${Date.now()}@example.com`;
const password = 'correct-horse';

const signup = await api('POST', '/api/register', { body: { name: 'Mona Test', email, password, role: 'admin' }, expect: 201 });
assert.equal(signup.user.role, 'student');
step('register, and asking for the admin role is ignored');

const customer = (await api('POST', '/api/login', { body: { email, password } })).token;
await api('POST', '/api/login', { body: { email, password: 'wrong-password' }, expect: 401 });
const admin = (await api('POST', '/api/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } })).token;
step('login as customer and as admin');

const product = { title: `Test lamp ${Date.now()}`, description: 'Made by the e2e test', price: 250, stock: 5 };
await api('POST', '/api/products', { token: customer, body: product, expect: 403 });
const created = (await api('POST', '/api/products', { token: admin, body: product, expect: 201 })).data;
const id = created.id || created._id;
assert.ok((await api('GET', '/api/products?limit=100')).data.some((p) => p._id === id));
step('admin adds a product, a customer cannot');

await api('POST', '/api/cart/add', { token: customer, body: { productId: id, quantity: 99 }, expect: 400 });
const { cart } = await api('POST', '/api/cart/add', { token: customer, body: { productId: id, quantity: 3 } });
assert.equal(cart.totalAmount, 750);
step('add to cart, more than the stock is refused');

const shippingAddress = { street: '1 Test St', city: 'Cairo', country: 'Egypt' };
const { order } = await api('POST', '/api/orders/create', { token: customer, body: { shippingAddress }, expect: 201 });
assert.equal(order.totalAmount, 750);
assert.equal(await stockOf(id), 2);
assert.equal((await api('GET', '/api/cart', { token: customer })).cart.items.length, 0);
step('order: stock goes down and the cart is emptied');

assert.ok((await api('GET', '/api/orders/my-orders', { token: customer })).orders.some((o) => o._id === order._id));
await api('GET', '/api/orders/admin/all', { token: customer, expect: 403 });
await api('PATCH', `/api/orders/${order._id}/cancel`, { token: customer });
await api('PATCH', `/api/orders/${order._id}/cancel`, { token: customer, expect: 400 });
assert.equal(await stockOf(id), 5);
step('cancel: stock comes back once, not twice');

// Two customers race for the last items: exactly one may win
await api('PUT', `/api/products/${id}`, { token: admin, body: { stock: 1 } });
const rivals = await Promise.all([1, 2].map(async (n) => {
  const body = { name: `Rival ${n}`, email: `r${n}-${email}`, password };
  await api('POST', '/api/register', { body, expect: 201 });
  const { token } = await api('POST', '/api/login', { body });
  await api('POST', '/api/cart/add', { token, body: { productId: id, quantity: 1 } });
  return token;
}));
const results = await Promise.all(rivals.map((token) => fetch(`${BASE}/api/orders/create`, {
  method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: '{}',
}).then((r) => r.status)));
assert.deepEqual(results.sort(), [201, 409]);
assert.equal(await stockOf(id), 0);
step('two orders for the last item: one wins, one gets 409');

assert.ok((await api('GET', '/api/orders/admin/stats', { token: admin })).stats.totalOrders >= 2);
await api('DELETE', `/api/products/${id}`, { token: admin });
await api('GET', `/api/products/${id}`, { expect: 404 });
step('admin stats and delete');

console.log('\nAll steps passed');
