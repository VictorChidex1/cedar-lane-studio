import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Firestore transactions against the emulator need a little headroom.
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
})
