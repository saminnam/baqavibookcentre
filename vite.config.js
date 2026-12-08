import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from "@tailwindcss/vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Emit modern-but-widely-supported syntax; smaller output than the default esnext target
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          // Stable vendor chunks -> better HTTP caching across deploys
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'swiper-vendor': ['swiper'],
          'icon-vendor': ['lucide-react'],
          'net-vendor': ['axios', 'react-toastify'],
        },
      },
    },
  },
})
