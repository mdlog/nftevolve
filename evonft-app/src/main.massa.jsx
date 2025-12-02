/**
 * Main entry point for Massa Network
 * Use this instead of main.jsx for Massa deployment
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.massa.jsx';
import './index.css';

console.log('🚀 EvoNFT starting on Massa Network...');
console.log('📍 NFT Contract:', import.meta.env.VITE_MASSA_NFT_CONTRACT);
console.log('📍 Staking Contract:', import.meta.env.VITE_MASSA_STAKING_CONTRACT);
console.log('📍 Marketplace Contract:', import.meta.env.VITE_MASSA_MARKETPLACE_CONTRACT);

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
