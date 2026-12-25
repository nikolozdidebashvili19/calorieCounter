import { defineConfig } from 'vitest/config';
export default defineConfig({
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), 'server-only': new URL('./tests/empty.js', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1') } },
  test: { testTimeout: 45_000, include: ['tests/**/*.test.js'] },
});
