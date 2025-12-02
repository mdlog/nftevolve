/**
 * Re-deploy EvolvableNFT Contract to Massa Buildnet
 * 
 * Use this to update the NFT contract with latest feed/train functions
 */

import 'dotenv/config';
import {
    Account,
    Args,
    Mas,
    SmartContract,
    JsonRpcProvider,
} from '@massalabs/massa-web3';
import { getScByteCode } from './utils';
import * as fs from 'fs';
import * as path from 'path';

async function main() {
    console.log('🚀 Re-deploying EvolvableNFT to Massa Buildnet\n');
    console.log('═'.repeat(60));

    // Create account from env
    const account = await Account.fromEnv();
    console.log(`👤 Deployer: ${account.address}`);

    // Create provider
    const provider = JsonRpcProvider.buildnet(account);

    // Check balance
    try {
        const addresses = await provider.getAddresses([account.address]);
        if (addresses && addresses.length > 0) {
            const balanceMAS = Number(addresses[0].final_balance) / 1e9;
            console.log(`💰 Balance: ${balanceMAS.toFixed(4)} MAS\n`);
            if (balanceMAS < 10) {
                console.log('⚠️  Need at least 10 MAS for deployment!');
                console.log('   Get test MAS from: https://buildnet.massa.net\n');
                return;
            }
        }
    } catch (e) {
        console.log('💰 Balance: (checking skipped)\n');
    }

    // Load bytecode
    console.log('📦 Loading EvolvableNFT bytecode...');
    const nftByteCode = getScByteCode('build', 'main.wasm');
    console.log(`   Size: ${nftByteCode.length} bytes\n`);

    const maxGas = BigInt(3_900_000_000);
    const deployCoins = Mas.fromString('10');

    // Deploy NFT Contract
    console.log('📤 Deploying EvolvableNFT...');
    console.log('   This contract includes: feed, train, getStats, tokenXP functions\n');

    const nftArgs = new Args()
        .addString('EvoNFT')
        .addString('ENFT')
        .addString(account.address);

    const nftContract = await SmartContract.deploy(
        provider,
        nftByteCode,
        nftArgs,
        { coins: deployCoins, maxGas }
    );

    const nftAddress = nftContract.address;
    console.log(`✅ Deployed at: ${nftAddress}\n`);

    // Get events
    try {
        const events = await provider.getEvents({
            smartContractAddress: nftAddress,
        });
        console.log('📋 Events:');
        for (const event of events) {
            console.log(`   ${event.data}`);
        }
    } catch (e) {
        console.log('📋 Events: (fetch skipped)');
    }

    // Save deployment info
    const deploymentInfo = {
        network: 'buildnet',
        timestamp: new Date().toISOString(),
        deployer: account.address,
        nftContract: nftAddress,
        features: ['mint', 'feed', 'train', 'evolve', 'tokenXP', 'getStats', 'ASC'],
        explorer: `https://buildnet.massexplo.io/address/${nftAddress}`,
    };

    const deploymentsDir = path.join(process.cwd(), 'deployments');
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    fs.writeFileSync(
        path.join(deploymentsDir, 'nft-redeploy.json'),
        JSON.stringify(deploymentInfo, null, 2)
    );

    // Summary
    console.log('\n' + '═'.repeat(60));
    console.log('🎉 NFT CONTRACT RE-DEPLOYED!\n');
    console.log(`New NFT Contract: ${nftAddress}`);
    console.log('═'.repeat(60));

    console.log('\n📝 Update your frontend .env with:\n');
    console.log(`VITE_MASSA_NFT_CONTRACT=${nftAddress}`);

    console.log('\n⚠️  IMPORTANT: After updating .env:');
    console.log('   1. Rebuild frontend: npm run build');
    console.log('   2. Re-upload to DeWeb');
    console.log('   3. Mint new NFTs (old NFTs are on old contract)');

    console.log('\n📁 Deployment info saved to deployments/nft-redeploy.json');
}

main().catch(console.error);
