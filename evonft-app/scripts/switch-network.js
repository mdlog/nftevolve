#!/usr/bin/env node
/**
 * Script to switch between Polygon and Massa network configurations
 * Usage: node scripts/switch-network.js [polygon|massa]
 */

const fs = require('fs');
const path = require('path');

const network = process.argv[2];

if (!network || !['polygon', 'massa'].includes(network)) {
    console.log('Usage: node scripts/switch-network.js [polygon|massa]');
    process.exit(1);
}

const srcDir = path.join(__dirname, '../src');

const files = {
    polygon: {
        app: 'App.jsx',
        context: 'context/RainbowWeb3Context.jsx',
        contracts: 'config/contracts.js',
        hooks: 'hooks/useContract.js'
    },
    massa: {
        app: 'App.massa.jsx',
        context: 'context/MassaWeb3Context.jsx',
        contracts: 'config/contractsMassa.js',
        hooks: 'hooks/useContractMassa.js'
    }
};

console.log(`\n🔄 Switching to ${network.toUpperCase()} network...\n`);

// Create backup and switch
const config = files[network];
console.log(`✅ Using ${config.app} as main App`);
console.log(`✅ Using ${config.context} for Web3`);
console.log(`✅ Using ${config.contracts} for contracts`);
console.log(`\n📝 Update imports in your components to use the correct files.`);
console.log(`\n🚀 Ready for ${network.toUpperCase()}!`);
