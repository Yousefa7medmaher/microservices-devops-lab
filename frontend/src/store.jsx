import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, loadSession, saveSession } from './api.js';

const Store = createContext(null);
export const useStore = () => useContext(Store);

const EMPTY = { items: [], totalItems: 0, totalAmount: 0 };

export function StoreProvider({ children }) {
  const [session, setSession] = useState(loadSession);
  const [cart, setCart] = useState(EMPTY);
  const [notice, setNotice] = useState(null);

  const say = useCallback((text, bad = false) => setNotice({ text, bad, at: Date.now() }), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const signOut = useCallback(() => {
    saveSession(null);
    setSession(null);
    setCart(EMPTY);
  }, []);

  useEffect(() => {
    const expired = () => {
      signOut();
      say('You were signed out. Sign in again to continue.', true);
    };
    window.addEventListener('session-expired', expired);
    return () => window.removeEventListener('session-expired', expired);
  }, [signOut, say]);

  const refreshCart = useCallback(async () => {
    const data = await api('/cart');
    setCart(data.cart);
  }, []);

  useEffect(() => {
    if (session) refreshCart().catch(() => {});
  }, [session, refreshCart]);

  const signIn = useCallback(async (email, password) => {
    const next = await api('/login', { method: 'POST', body: { email, password } });
    saveSession(next);
    setSession(next);
    return next.user;
  }, []);

  // Every cart call answers with the whole cart, so the page never does its own sums
  const changeCart = useCallback(async (path, options) => {
    const data = await api(`/cart${path}`, options);
    setCart(data.cart);
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, cart, notice, say, signIn, signOut, changeCart, refreshCart }),
    [session, cart, notice, say, signIn, signOut, changeCart, refreshCart]
  );
  return <Store.Provider value={value}>{children}</Store.Provider>;
}

// Loads data for a page: { data, error, loading, reload }
export function useLoad(load, key) {
  const [state, setState] = useState({ loading: true });
  const [round, setRound] = useState(0);
  useEffect(() => {
    let current = true;
    setState((old) => ({ data: old.key === key ? old.data : undefined, key, loading: true }));
    load().then(
      (data) => current && setState({ data, key, loading: false }),
      (error) => current && setState({ error, key, loading: false })
    );
    // An answer that arrives after the page moved on is ignored
    return () => { current = false; };
  }, [key, round]);
  return { ...state, reload: () => setRound((n) => n + 1) };
}
