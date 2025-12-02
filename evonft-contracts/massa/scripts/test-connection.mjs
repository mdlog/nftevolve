/**
 * Test Massa Network Connection
 * 
 * Usage: node scripts/test-connection.mjs
 */

import { Account, JsonRPCClient, PublicAPI } from '@massalabs/massa-web3';

const PRIVATE_KEY = 'S1ri6yXn9BWUDNEaiv3G61LKoH6wSHrxbSxdmFaauY5a1jCFyDM';
const BUILDNET_URL = 'https://buildnet.massa.net/api/v2';

async function main() {
    console.log('🔍 Testing Massa Buildnet Connection...\n');

    try {
        // Create account from secret key
        console.log('🔑 Creating account from secret key...');
        const account = await Account.fromSecretKey(PRIVATE_KEY);
        console.log(`✅ Account created`);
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
        console.log(`   Node ID: ${status.node_id?.substring(0, 30)}...`);

        // Get address info
        console.log('\n💰 Getting balance...');
        const addressInfo = await publicApi.getAddresses([account.address]);

        if (addressInfo && addressInfo.length > 0) {
            const info = addressInfo[0];
            const balanceNano = BigInt(info.final_balance || '0');
            const balanceMAS = Number(balanceNano) / 1e9;
            console.log(`   Balance: ${balanceMAS.toFixed(4)} MAS`);
            console.log(`   Balance: ${balanceNano} nanoMAS`);

            if (balanceMAS < 1) {
                console.log('\n⚠️  Low balance! Get test MAS from:');
                console.log('   https://buildnet.massa.net');
            }
        }

        console.log('\n✅ Connection successful!');
        console.log('\n📋 Ready to deploy contracts.');

    } catch (error) {
        console.error('\n❌ Error:', error.message);

        if (error.message.includes('fetch')) {
            console.log('\n💡 Network might be unreachable.');
            console.log('   Check: https://buildnet.massa.net');
        }
    }
}

main();
