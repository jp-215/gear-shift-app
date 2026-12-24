import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // `globals` lets Testing Library clear the page after each test.
  test: { environment: 'jsdom', globals: true },
})
