/**
 * Simple Massa Connection Test (ESM)
 */

import { ClientFactory, DefaultProviderUrls } from '@massalabs/massa-web3';

const MASSA_PRIVATE_KEY = 'S1ri6yXn9BWUDNEaiv3G61LKoH6wSHrxbSxdmFaauY5a1jCFyDM';

async function main() {
    console.log('🔍 Testing Massa Buildnet Connection...\n');

    try {
        // Create client with secret key
        const client = await ClientFactory.createDefaultClient(
            DefaultProviderUrls.BUILDNET,
            true,
            { secretKey: MASSA_PRIVATE_KEY }
        );

        console.log('✅ Client created successfully');

        // Get wallet accounts
        const accounts = await client.wallet().getWalletAccounts();
        console.log(`📋 Accounts: ${accounts.length}`);

        if (accounts.length > 0) {
            const address = accounts[0].address;
            console.log(`👤 Address: ${address}`);

            // Get balance
            const addressInfo = await client.publicApi().getAddresses([address]);
            if (addressInfo && addressInfo[0]) {
                const balance = addressInfo[0].final_balance;
                console.log(`💰 Balance: ${balance} nanoMAS`);
                console.log(`💰 Balance: ${(Number(balance) / 1e9).toFixed(4)} MAS`);
            }
        }

        // Get network status
        const status = await client.publicApi().getNodeStatus();
        console.log(`\n📡 Network Status:`);
        console.log(`   Version: ${status.version}`);
        console.log(`   Node ID: ${status.node_id?.substring(0, 20)}...`);

        console.log('\n✅ Connection successful!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    }
}

main();
