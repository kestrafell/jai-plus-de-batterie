import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative links, so that dist/ works from any folder.
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
})
