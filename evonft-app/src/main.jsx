import React from 'react'
import ReactDOM from 'react-dom/client'
// TEMPORARY: Force Massa mode - change to App.jsx for Polygon
import App from './App.massa.jsx'
import './index.css'

console.log('🚀 Starting EvoNFT on Massa Network...')

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)
