import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Vite config for Massa Network deployment
 */
export default defineConfig({
    plugins: [react()],
    server: {
        host: true,
        port: 3021,
        open: true,
        strictPort: false,
    },
    build: {
        outDir: 'dist-massa',
        rollupOptions: {
            input: './index-massa.html'
        }
    }
})
