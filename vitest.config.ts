import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./inertia', import.meta.url)),
    },
  },
  test: {
    include: ['inertia/lib/**/*.spec.ts'],
    environment: 'node',
    globals: true,
  },
})
