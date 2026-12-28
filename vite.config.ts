import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages対応のため相対パス('./')を設定
export default defineConfig({
  plugins: [react()],
  base: './',
})
