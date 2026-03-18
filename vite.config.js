import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  build: {
    cssMinify: 'lightningcss'
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
  base: '/mudae-sorter/',
})