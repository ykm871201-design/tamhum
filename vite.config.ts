import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/@firebase/') || id.includes('/firebase/')) return 'firebase'
        },
      },
    },
  },
})
