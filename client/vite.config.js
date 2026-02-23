import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Output to server/public so the Express server can serve it in production
    outDir: path.resolve(__dirname, '../server/public'),
    emptyOutDir: true,
  },
})
