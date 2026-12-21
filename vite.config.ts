import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // relative paths, so the built site works from any folder (GitHub Pages serves it at /portfolio/)
  base: './',
  plugins: [react(), tailwindcss()],
})
