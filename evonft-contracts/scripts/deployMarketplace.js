/**
 * Deploy/Redeploy Marketplace Contract to Massa Buildnet
 * 
 * Steps:
 * 1. Compile the contract
 * 2. Deploy to Massa
 * 3. Initialize with NFT contract address
 * 4. Set marketplace address in NFT contract
 * 
 * Usage: node scripts/deployMarketplace.js
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');

const MASSA_PRIVATE_KEY = process.env.MASSA_PRIVATE_KEY;
const BUILDNET_URL = 'https://buildnet.massa.net/api/v2';
const NFT_CONTRACT = process.env.MASSA_NFT_CONTRACT || 'AS1wKhrsY7Ktmp5MqtnXg2BvZddHDfxMPy3hxmdetXPSsbQLZJJp';

async function main() {
    console.log('🚀 Deploying Marketplace Contract to Massa Buildnet...\n');

    if (!MASSA_PRIVATE_KEY) {
        console.error('❌ MASSA_PRIVATE_KEY not set in .env');
        process.exit(1);
    }

    const massaWeb3 = await import('@massalabs/massa-web3');
    const { Account, JsonRPCClient, PublicAPI, SmartContract, Args, Mas } = massaWeb3;

    try {
        // Create account
        console.log('🔑 Loading account...');
        const account = await Account.fromSecretKey(MASSA_PRIVATE_KEY);
        console.log(`👤 Address: ${account.address}`);

        // Create client
        const client = new JsonRPCClient(BUILDNET_URL);
        const publicApi = new PublicAPI(client);

        // Check balance
        const addressInfo = await publicApi.getAddresses([account.address]);
        if (addressInfo && addressInfo.length > 0) {
            const balanceMAS = Number(BigInt(addressInfo[0].final_balance || '0')) / 1e9;
            console.log(`💰 Balance: ${balanceMAS.toFixed(4)} MAS`);
        }

        // Read compiled WASM
        const wasmPath = path.join(__dirname, '../massa/build/Marketplace.wasm');
        if (!fs.existsSync(wasmPath)) {
            console.log('\n⚠️  WASM not found. Please compile first:');
            console.log('   cd evonft-contracts/massa && npx massa-as-compile');
            process.exit(1);
        }

        const wasmBytes = fs.readFileSync(wasmPath);
        console.log(`📦 WASM size: ${wasmBytes.length} bytes`);

        // Deploy contract
        console.log('\n📤 Deploying Marketplace contract...');

        // Constructor args: nftContract address
        const constructorArgs = new Args().addString(NFT_CONTRACT);

        const deployResult = await SmartContract.deploy(
            publicApi,
            account,
            wasmBytes,
            constructorArgs.serialize(),
            {
                maxGas: BigInt(4_000_000_000),
                maxCoins: Mas.fromString('5'), // 5 MAS for storage
            }
        );

        console.log('✅ Marketplace deployed!');
        console.log(`📍 Contract Address: ${deployResult.address}`);
        console.log(`📝 Operation ID: ${deployResult.operationId}`);

        // Update .env files
        console.log('\n📝 Update these in your .env files:');
        console.log(`VITE_MASSA_MARKETPLACE_CONTRACT=${deployResult.address}`);
        console.log(`MASSA_MARKETPLACE_CONTRACT=${deployResult.address}`);

        console.log('\n⚠️  IMPORTANT: You also need to set marketplace in NFT contract:');
        console.log(`   Call setMarketplace("${deployResult.address}") on NFT contract`);

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error.stack);
    }
}

main();
