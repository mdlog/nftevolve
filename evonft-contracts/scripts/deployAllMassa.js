/**
 * Deploy All EvoNFT Contracts to Massa Buildnet
 * Using child_process to call npx massa-cli
 * Usage: node scripts/deployAllMassa.js
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const MASSA_PRIVATE_KEY = process.env.MASSA_PRIVATE_KEY;

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
    console.log('🚀 Deploying EvoNFT Contracts to Massa Buildnet...\n');

    if (!MASSA_PRIVATE_KEY) {
        console.error('❌ MASSA_PRIVATE_KEY not set in .env');
        process.exit(1);
    }

    // First, let's try to use the older massa-web3 API that actually works
    // by downgrading to a version that's known to work

    console.log('📦 Checking WASM files...');
    const wasmDir = path.join(__dirname, '../massa/build');

    const nftPath = path.join(wasmDir, 'EvolvableNFT.wasm');
    const stakingPath = path.join(wasmDir, 'StakingPool.wasm');
    const marketplacePath = path.join(wasmDir, 'Marketplace.wasm');

    if (!fs.existsSync(nftPath)) {
        console.error('❌ EvolvableNFT.wasm not found. Run: npm run build:massa');
        process.exit(1);
    }
    if (!fs.existsSync(stakingPath)) {
        console.error('❌ StakingPool.wasm not found. Run: npm run build:massa');
        process.exit(1);
    }
    if (!fs.existsSync(marketplacePath)) {
        console.error('❌ Marketplace.wasm not found. Run: npm run build:massa');
        process.exit(1);
    }

    console.log('✅ All WASM files found\n');

    // Print deployment instructions for manual deployment
    console.log('='.repeat(60));
    console.log('📋 MANUAL DEPLOYMENT INSTRUCTIONS');
    console.log('='.repeat(60));
    console.log('\nDue to massa-web3 library issues, please deploy manually:\n');

    console.log('Option 1: Use Massa Station (Recommended)');
    console.log('  1. Download Massa Station: https://station.massa.net/');
    console.log('  2. Import your wallet using private key');
    console.log('  3. Go to Smart Contracts > Deploy');
    console.log('  4. Upload each WASM file:\n');
    console.log(`     - ${nftPath}`);
    console.log(`     - ${stakingPath}`);
    console.log(`     - ${marketplacePath}`);

    console.log('\nOption 2: Use Massa Web CLI');
    console.log('  1. Install: cargo install massa_client');
    console.log('  2. Connect to buildnet');
    console.log('  3. Deploy contracts\n');

    console.log('Option 3: Use the Massa Buildnet Explorer');
    console.log('  https://buildnet.massa.net/\n');

    // Try one more time with a simpler approach
    console.log('='.repeat(60));
    console.log('🔄 Attempting deployment with simplified approach...');
    console.log('='.repeat(60) + '\n');

    try {
        const massa = await import('@massalabs/massa-web3');
        const { Account, Web3Provider, Mas } = massa;

        console.log('🔑 Loading account...');
        const account = await Account.fromPrivateKey(MASSA_PRIVATE_KEY);
        console.log(`👤 Address: ${account.address.toString()}`);

        console.log('🌐 Connecting to Buildnet...');
        const provider = Web3Provider.buildnet(account);

        const balance = await provider.balance(false);
        console.log(`💰 Balance: ${Mas.toString(balance)} MAS\n`);

        // Read bytecode
        const nftWasm = fs.readFileSync(nftPath);
        console.log(`📦 NFT WASM size: ${nftWasm.length} bytes`);

        // Try the raw provider.deploy method
        console.log('\n📦 Deploying EvolvableNFT...');

        // Build deployment parameters manually
        const deployParams = {
            byteCode: nftWasm,
            coins: 5000000000n, // 5 MAS in nanoMAS
            maxGas: 4000000000n,
            parameter: new Uint8Array() // empty constructor args
        };

        console.log('Calling provider.deploySC...');
        const result = await provider.deploySC(deployParams);

        console.log('✅ Deployment result:', result);
        if (result && result.address) {
            console.log(`✅ NFT Contract Address: ${result.address}`);
        }

    } catch (error) {
        console.error('\n❌ Deployment failed:', error.message);
        console.log('\n💡 The massa-web3 v5.x library has known issues.');
        console.log('   Please use Massa Station for deployment instead.');
        console.log('\n📍 Your WASM files are ready at:');
        console.log(`   ${nftPath}`);
        console.log(`   ${stakingPath}`);
        console.log(`   ${marketplacePath}`);
    }
}

main();
