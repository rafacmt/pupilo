import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  // The Expo app's aliases, so its pure modules run in this suite too.
  resolve: {
    alias: [
      { find: /^@pupilo\//, replacement: at('./') },
      { find: /^@\//, replacement: at('./mobile/src/') },
    ],
  },
  test: { include: ['**/*.test.ts'], exclude: ['**/node_modules/**', '.next'], passWithNoTests: true },
})
