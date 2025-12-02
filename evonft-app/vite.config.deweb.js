import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Konfigurasi khusus untuk deploy ke Massa DeWeb
export default defineConfig({
    plugins: [react()],
    root: '.',
    publicDir: 'public',

    // PENTING: Base path relative untuk DeWeb
    base: './',

    define: {
        'import.meta.env.VITE_USE_MASSA': JSON.stringify(true),
        'import.meta.env.VITE_DEWEB': JSON.stringify(true)
    },

    build: {
        outDir: 'dist-deweb',

        // Optimasi untuk DeWeb (file size matters on-chain)
        // Pakai esbuild (default, lebih cepat) instead of terser
        minify: 'esbuild',

        // Entry point khusus DeWeb dengan HashRouter
        rollupOptions: {
            input: {
                index: resolve(__dirname, 'index-deweb.html')
            },
            output: {
                manualChunks: {
                    'vendor': ['react', 'react-dom', 'react-router-dom'],
                    'web3': ['ethers', 'viem', 'wagmi']
                },
                // Ensure relative paths in output
                entryFileNames: 'assets/[name]-[hash].js',
                chunkFileNames: 'assets/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash].[ext]'
            }
        },

        // Limit chunk size (DeWeb has storage costs)
        chunkSizeWarningLimit: 500
    },

    server: {
        host: true,
        port: 3021
    },

    preview: {
        port: 3022
    }
})
