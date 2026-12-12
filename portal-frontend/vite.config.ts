import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  host: '127.0.0.1',
  allowedHosts: ['jarvis.localhost'],
  proxy: { '/api': 'http://localhost:8081' },
  },
})
