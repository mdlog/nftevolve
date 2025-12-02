import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Check if building for Massa - default to true for now
const useMassa = process.env.VITE_USE_MASSA !== 'false'

export default defineConfig({
    plugins: [react()],
    root: '.',
    publicDir: 'public',
    server: {
        host: true,
        port: 3021,
        open: '/index-massa.html',
        strictPort: false,
    },
    define: {
        'import.meta.env.VITE_USE_MASSA': JSON.stringify(useMassa)
    },
    build: {
        outDir: 'dist-massa',
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index-massa.html')
            }
        }
    }
})
