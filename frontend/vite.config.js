import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development Vite plays the part that the gateway plays in Docker Compose
// and the Ingress plays on Kubernetes: one address, routed by path.
const to = (port) => ({ target: `http://localhost:${port}` });

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/products': to(3000),
      '/api/cart': to(3003),
      '/api/orders': to(3004),
      '/api': to(5000),
    },
  },
});
