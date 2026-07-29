import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Proxy para evitar problemas de CORS contra el backend en :3000
    proxy: {
      '/analyze': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
