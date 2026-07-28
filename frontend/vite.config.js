import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://ai-news-platform-1-dziz.onrender.com',
        changeOrigin: true,
      },
    },
  },
})
