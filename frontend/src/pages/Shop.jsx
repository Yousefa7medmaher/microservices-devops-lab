import { Link, useSearchParams } from 'react-router-dom';
import { api, idOf, money } from '../api.js';
import { Loading, Picture, Problem } from '../parts.jsx';
import { useLoad, useStore } from '../store.jsx';

const PAGE = 24;

export default function Shop() {
  const { user } = useStore();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'createdAt:-1';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const paging = `limit=${PAGE + 1}&skip=${(page - 1) * PAGE}`; // one extra tells us if there is a next page
  const url = q ? `/products/search?q=${encodeURIComponent(q)}&${paging}` : `/products?sort=${sort}&${paging}`;
  const { data, error, loading, reload } = useLoad(() => api(url), url);
  const products = data?.data ?? [];

  const go = (changes) => {
    const next = Object.entries({ q, sort, ...changes }).filter(([k, v]) => v && !(k === 'sort' && v === 'createdAt:-1'));
    setParams(Object.fromEntries(next));
  };

  return (
    <>
      <section className="front">
        <h1>What do you need from the shop?</h1>
        <form role="search" key={q} onSubmit={(e) => { e.preventDefault(); go({ q: new FormData(e.target).get('q').trim() }); }}>
          <input name="q" type="search" defaultValue={q} placeholder="Lamp, notebook, kettle" aria-label="Search the shop" />
          <button>Search</button>
        </form>
      </section>

      <div className="bar">
        <h2>{q ? `Results for “${q}”` : 'On the shelves'}</h2>
        {q ? (
          <button className="link" onClick={() => go({ q: '' })}>Show everything</button>
        ) : (
          <label>Sort by{' '}
            <select value={sort} onChange={(e) => go({ sort: e.target.value })}>
              <option value="createdAt:-1">Newest</option>
              <option value="price:1">Lowest price</option>
              <option value="price:-1">Highest price</option>
              <option value="title:1">Name</option>
            </select>
          </label>
        )}
      </div>

      {error && <Problem error={error} retry={reload} />}
      {loading && !data && <Loading />}
      {data && products.length === 0 && (
        <div className="empty">
          <h2>{q ? 'No product matches that' : 'The shelves are empty'}</h2>
          <p>{q ? 'Search uses whole words, so try a different one.' : 'Products appear here as soon as they are added.'}</p>
          {!q && user?.role === 'admin' && <Link className="button" to="/admin">Add a product</Link>}
        </div>
      )}

      <ul className="shelves">
        {products.slice(0, PAGE).map((product) => (
          <li key={idOf(product)}>
            <Link to={`/product/${idOf(product)}`}>
              <Picture src={product.images?.[0]} title={product.title} />
              <span className="shelf" />
              <span className={product.stock > 0 ? 'tag' : 'tag out'}>{product.stock > 0 ? money(product.price) : 'Sold out'}</span>
              <h3>{product.title}</h3>
            </Link>
          </li>
        ))}
      </ul>

      {(page > 1 || products.length > PAGE) && (
        <nav className="pages" aria-label="Pages">
          <button disabled={page === 1} onClick={() => go({ page: page - 1 })}>Previous</button>
          <span>Page {page}</span>
          <button disabled={products.length <= PAGE} onClick={() => go({ page: page + 1 })}>Next</button>
        </nav>
      )}
    </>
  );
}
