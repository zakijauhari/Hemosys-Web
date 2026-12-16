import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { HEADERS_TEMPLATE } from './src/lib/security/headers-template'
import { renderHeaders } from './src/lib/security/csp'

// Emit `_headers` dengan origin Supabase sebenarnya (termasuk custom domain)
// agar CSP `connect-src` tidak bergantung pada wildcard.
function cspHeadersPlugin(): Plugin {
  let root = ''
  let mode = 'production'

  return {
    name: 'sirani-csp-headers',
    apply: 'build',
    configResolved(config) {
      root = config.root
      mode = config.mode
    },
    generateBundle() {
      const env = loadEnv(mode, root, 'VITE_')
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: renderHeaders(HEADERS_TEMPLATE, {
          supabaseUrl: env.VITE_SUPABASE_URL,
          extraConnectSrc: env.VITE_CSP_CONNECT_SRC,
        }),
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), cspHeadersPlugin()],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:8788',
    },
  },
})