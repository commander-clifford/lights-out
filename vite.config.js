import { defineConfig } from 'vite';

// GitHub Pages serves the public game at the domain root and the active
// rebuild under /development/. The same source can therefore build both.
export default defineConfig({
  base: process.env.PAGES_TARGET === 'development' ? '/development/' : '/',
});
