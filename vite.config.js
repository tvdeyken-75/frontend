import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  
  // Resolve configuration
  resolve: {
    alias: {
      // Create aliases for easier imports
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@services': fileURLToPath(new URL('./src/services', import.meta.url)),
      '@components': fileURLToPath(new URL('./src/components', import.meta.url)),
      '@styles': fileURLToPath(new URL('./src/styles', import.meta.url)),
      '@assets': fileURLToPath(new URL('./src/assets', import.meta.url)),
      '@rechnung': fileURLToPath(new URL('./src/components/Rechnung', import.meta.url)),
      '@tourplanung': fileURLToPath(new URL('./src/components/Tourplanung', import.meta.url)),
      '@kunden': fileURLToPath(new URL('./src/components/Kunden', import.meta.url)),
      '@company': fileURLToPath(new URL('./src/components/companydaten', import.meta.url)),
      '@utils': fileURLToPath(new URL('./src/utils', import.meta.url)),
      '@lib': fileURLToPath(new URL('./src/lib', import.meta.url))
    }
  },

  // Server configuration
  server: {
    port: 5173,
    strictPort: true,
    open: false,
    cors: true,
    
    // Proxy configuration for TomTom API and PocketBase API
    proxy: {
      '/api': {
        target: 'https://api.tomtom.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            // Add CORS headers
            proxyReq.setHeader('Access-Control-Allow-Origin', '*')
            proxyReq.setHeader('Access-Control-Allow-Methods', 'GET')
          });
        }
      },
      '/pocketbase': {
        target: 'http://127.0.0.1:8090',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/pocketbase/, '/api'),
        secure: false
      }
    },
    
    // Improved error handling
    hmr: {
      overlay: true
    }
  },

  // Build optimization
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Improved code splitting
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        }
      }
    },
    
    // Performance hints
    chunkSizeWarningLimit: 1000,
    sourcemap: true
  },

  // Optimizations
  optimizeDeps: {
    include: [
      'pocketbase',
      'react',
      'react-dom',
      'react-router-dom'
    ]
  }
})
