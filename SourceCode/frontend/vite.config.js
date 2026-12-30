import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api istekleri backend'e (localhost:5100) aktarılır; frontend kodu adres bilmez.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5100'
    }
  }
})
