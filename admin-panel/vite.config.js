import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// In development the panel calls /api on its own address and Vite passes it to the backend.
const api = {
  target: process.env.BACKEND_URL ?? 'http://localhost:8080',
  // For the browser this is one site, so the backend needs no cross-site check.
  // This lets the panel open from any address, such as a phone on the same Wi-Fi.
  configure: (proxy) => proxy.on('proxyReq', (request) => request.removeHeader('origin')),
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': api } },
})
