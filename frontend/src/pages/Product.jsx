import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money } from '../api.js';
import { Loading, Picture, Problem, Quantity, useAction } from '../parts.jsx';
import { useLoad, useStore } from '../store.jsx';

export default function Product() {
  const { id } = useParams();
  const { user, changeCart, say } = useStore();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [shown, setShown] = useState(0);
  const { data, error, reload } = useLoad(() => api(`/products/${encodeURIComponent(id)}`), id);

  const add = useAction(async () => {
    if (!user) return navigate('/sign-in', { state: { from: `/product/${id}` } });
    await changeCart('/add', { method: 'POST', body: { productId: id, quantity } });
    say('Added to cart');
  });

  if (error) return <Problem error={error} retry={error.status >= 500 ? reload : undefined} />;
  if (!data) return <Loading />;
  const product = data.data;
  const images = product.images ?? [];

  return (
    <article className="product">
      <div>
        <Picture src={images[shown]} title={product.title} large />
        {images.length > 1 && (
          <div className="thumbs">
            {images.map((src, i) => (
              <button key={src} aria-label={`Photo ${i + 1}`} aria-pressed={i === shown} onClick={() => setShown(i)}><img src={src} alt="" /></button>
            ))}
          </div>
        )}
      </div>
      <div className="product-info">
        <Link to="/">Back to the shop</Link>
        <h1>{product.title}</h1>
        <p className="tag big">{money(product.price)}</p>
        <p className="description">{product.description}</p>
        {product.stock > 0 ? (
          <>
            <p className={product.stock <= 5 ? 'low' : 'in-stock'}>{product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}</p>
            <div className="buy">
              <Quantity name={product.title} value={quantity} max={product.stock} onChange={setQuantity} />
              <button className="button" onClick={add.run} disabled={add.busy}>{user ? 'Add to cart' : 'Sign in to buy'}</button>
            </div>
          </>
        ) : <p className="low">Sold out. Check back later.</p>}
        {add.error && <p className="error" role="alert">{add.error}</p>}
      </div>
    </article>
  );
}
