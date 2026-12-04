import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site at https://lucasmelz-mindera.github.io/sdd-demo-india/
  base: '/sdd-demo-india/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
})
