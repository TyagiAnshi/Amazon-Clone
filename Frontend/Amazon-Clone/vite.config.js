import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // In development the browser talks only to this server, which forwards /api to the backend, so cookies stay same-origin
  server: { proxy: { '/api': loadEnv(mode, process.cwd(), 'VITE_').VITE_API_PROXY || 'http://localhost:4000' } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.js'] },
}))
