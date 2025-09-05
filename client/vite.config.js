import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Add the server proxy configuration here
  server: {
    proxy: {
      // any request that starts with /api will be proxied
      '/api': {
        target: 'http://localhost:5000', // your backend server
        changeOrigin: true,
      }
    }
  }
})