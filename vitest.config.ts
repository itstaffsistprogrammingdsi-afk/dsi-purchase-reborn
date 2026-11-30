import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['inertia/lib/measure-core/**/*.spec.ts'],
    environment: 'node',
    globals: true,
  },
})
