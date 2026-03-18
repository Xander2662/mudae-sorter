import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  build: {
    cssMinify: 'lightningcss' // Explicitly tell Vite 8 to use LightningCSS
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
})