import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** Also in vercel.json. The only other server is Anthropic's, and only with the visitor's own key. */
const headers = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://api.anthropic.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

export default defineConfig({
  plugins: [react()],
  // Inlined fonts would need a weaker security policy.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
  preview: { headers },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
