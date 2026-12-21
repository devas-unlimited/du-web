import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import contentPlugin from './vite-plugin-content.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [contentPlugin(), react()],
})
