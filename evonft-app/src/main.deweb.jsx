/**
 * Main entry point for Massa DeWeb deployment
 * Uses HashRouter-based App for static hosting compatibility
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.deweb.jsx';
import './index.css';

console.log('🌐 EvoNFT starting on Massa DeWeb...');
console.log('📍 NFT Contract:', import.meta.env.VITE_MASSA_NFT_CONTRACT);
console.log('📍 Staking Contract:', import.meta.env.VITE_MASSA_STAKING_CONTRACT);
console.log('📍 Marketplace Contract:', import.meta.env.VITE_MASSA_MARKETPLACE_CONTRACT);

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
