import { defineConfig } from 'vitest/config';

// Unit tests live next to the code they test, as src/**/*.spec.ts.
// `npm test` runs them once; `npm run test:watch` re-runs on every change.
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
  },
});
