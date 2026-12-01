import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The translations are in ../shared, outside this folder.
  server: { port: 5173, fs: { allow: ['..'] } },
});
