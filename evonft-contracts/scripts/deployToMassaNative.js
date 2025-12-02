/**
 * Deploy EvoNFT to Massa Network using Native Massa SDK v5
 * 
 * Massa uses AssemblyScript smart contracts, not Solidity!
 * This script demonstrates how to interact with Massa network.
 * 
 * Usage: node scripts/deployToMassaNative.js
 */

require('dotenv').config();

const MASSA_PRIVATE_KEY = process.env.MASSA_PRIVATE_KEY || 'S1ri6yXn9BWUDNEaiv3G61LKoH6wSHrxbSxdmFaauY5a1jCFyDM';
const BUILDNET_URL = 'https://buildnet.massa.net/api/v2';

async function main() {
    console.log('🚀 Connecting to Massa Buildnet...\n');

    // Dynamic import for ESM module
    const massaWeb3 = await import('@massalabs/massa-web3');

    console.log('📦 Available exports:', Object.keys(massaWeb3).slice(0, 10), '...');

    try {
        // Use Account class from massa-web3 v5
        const { Account, JsonRPCClient, PublicAPI } = massaWeb3;

        // Create account from secret key
        console.log('\n🔑 Creating account from secret key...');
        const account = await Account.fromSecretKey(MASSA_PRIVATE_KEY);
        console.log('✅ Account created');
        console.log(`👤 Address: ${account.address}`);

        // Create JSON-RPC client
        console.log('\n📡 Connecting to Massa Buildnet...');
        const client = new JsonRPCClient(BUILDNET_URL);

        // Create Public API
        const publicApi = new PublicAPI(client);

        // Get node status
        console.log('\n📊 Getting network status...');
        const status = await publicApi.getNodeStatus();
        console.log(`   Version: ${status.version}`);
        console.log('   Network: Buildnet');

        // Get address info
        console.log('\n💰 Getting balance...');
        const addressInfo = await publicApi.getAddresses([account.address]);
        if (addressInfo && addressInfo.length > 0) {
            const info = addressInfo[0];
            const balanceNano = BigInt(info.final_balance || '0');
            const balanceMAS = Number(balanceNano) / 1e9;
            console.log(`   Balance: ${balanceMAS.toFixed(4)} MAS`);
            console.log(`   Balance: ${balanceNano} nanoMAS`);
        }

        console.log('\n✅ Connection successful!');

        console.log('\n📋 Massa Network Info:');
        console.log('   - Massa uses AssemblyScript for smart contracts');
        console.log('   - Solidity contracts need to be rewritten');
        console.log('   - Use @massalabs/as-sdk for contract development');

        console.log('\n📚 Next Steps for EvoNFT on Massa:');
        console.log('   1. Install: npm install @massalabs/as-sdk');
        console.log('   2. Rewrite contracts in AssemblyScript');
        console.log('   3. Compile with: npx massa-as-compile');
        console.log('   4. Deploy using SmartContract class');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error.stack);
    }
}

main();
