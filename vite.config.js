import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // A simulated browser, so components can render in tests
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    // Reset every vi.fn() and vi.spyOn() between tests so no test sees
    // another test's calls or fake return values
    mockReset: true,
    restoreMocks: true,
  },
})
