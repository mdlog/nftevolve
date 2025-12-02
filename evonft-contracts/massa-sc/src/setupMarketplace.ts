/**
 * Setup Marketplace in NFT Contract
 */

import 'dotenv/config';
import {
    Account,
    Args,
    SmartContract,
    JsonRpcProvider,
} from '@massalabs/massa-web3';

const NFT_CONTRACT = 'AS1kNZRFCnDy6xiGCELsUEqxcjUoqusf36YSYZAnHZEMbCkHoqbo';
const MARKETPLACE_CONTRACT = 'AS12e2A4emZgA1WKogwy4ntbE9KmkiwteiZr7FPYpGDYzmZTdCQtb';

async function main() {
    console.log('🔧 Setting up Marketplace in NFT Contract\n');

    const account = await Account.fromEnv();
    console.log(`👤 Account: ${account.address}`);

    const provider = JsonRpcProvider.buildnet(account);

    // Create contract instance
    const nftContract = new SmartContract(provider, NFT_CONTRACT);

    console.log(`\n📍 NFT Contract: ${NFT_CONTRACT}`);
    console.log(`📍 Marketplace: ${MARKETPLACE_CONTRACT}`);

    console.log('\n📤 Calling setMarketplace...');

    try {
        const result = await nftContract.call(
            'setMarketplace',
            new Args().addString(MARKETPLACE_CONTRACT),
            { maxGas: BigInt(100_000_000) }
        );

        console.log('✅ Marketplace set successfully!');
        console.log(`   Operation ID: ${result.operationId}`);
    } catch (e) {
        console.error('❌ Error:', e);
    }
}

main().catch(console.error);
