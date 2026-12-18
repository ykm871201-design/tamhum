import tailwindcss from '@tailwindcss/vite'
export default {
  plugins: [tailwindcss()],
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
}
