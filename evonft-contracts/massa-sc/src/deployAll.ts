/**
 * Deploy All EvoNFT Contracts to Massa Buildnet
 * 
 * Deploys:
 * 1. EvolvableNFT (main NFT contract)
 * 2. StakingPool
 * 3. Marketplace
 * 4. BreedingLab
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
    console.log('🚀 EvoNFT Full Deployment to Massa Buildnet\n');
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
            if (balanceMAS < 20) {
                console.log('⚠️  Need at least 20 MAS for full deployment!');
                console.log('   Get test MAS from: https://buildnet.massa.net\n');
            }
        }
    } catch (e) {
        console.log('💰 Balance: (checking skipped)\n');
    }

    // Load bytecodes
    console.log('📦 Loading contract bytecodes...');
    const nftByteCode = getScByteCode('build', 'main.wasm');
    const stakingByteCode = getScByteCode('build', 'StakingPool.wasm');
    const marketplaceByteCode = getScByteCode('build', 'Marketplace.wasm');
    const breedingByteCode = getScByteCode('build', 'BreedingLab.wasm');
    console.log('   ✅ All bytecodes loaded\n');

    const maxGas = BigInt(3_900_000_000);
    const deployCoins = Mas.fromString('5');

    // ============ 1. DEPLOY NFT CONTRACT ============
    console.log('═'.repeat(60));
    console.log('1️⃣  Deploying EvolvableNFT...');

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
    console.log(`   ✅ Deployed at: ${nftAddress}\n`);

    // Wait a bit between deployments
    await sleep(3000);

    // ============ 2. DEPLOY STAKING CONTRACT ============
    console.log('2️⃣  Deploying StakingPool...');

    const stakingArgs = new Args().addString(nftAddress);

    const stakingContract = await SmartContract.deploy(
        provider,
        stakingByteCode,
        stakingArgs,
        { coins: deployCoins, maxGas }
    );

    const stakingAddress = stakingContract.address;
    console.log(`   ✅ Deployed at: ${stakingAddress}\n`);

    await sleep(3000);

    // ============ 3. DEPLOY MARKETPLACE CONTRACT ============
    console.log('3️⃣  Deploying Marketplace...');

    const marketplaceArgs = new Args().addString(nftAddress);

    const marketplaceContract = await SmartContract.deploy(
        provider,
        marketplaceByteCode,
        marketplaceArgs,
        { coins: deployCoins, maxGas }
    );

    const marketplaceAddress = marketplaceContract.address;
    console.log(`   ✅ Deployed at: ${marketplaceAddress}\n`);

    await sleep(3000);

    // ============ 4. DEPLOY BREEDING CONTRACT ============
    console.log('4️⃣  Deploying BreedingLab...');

    const breedingArgs = new Args().addString(nftAddress);

    const breedingContract = await SmartContract.deploy(
        provider,
        breedingByteCode,
        breedingArgs,
        { coins: deployCoins, maxGas }
    );

    const breedingAddress = breedingContract.address;
    console.log(`   ✅ Deployed at: ${breedingAddress}\n`);

    await sleep(3000);

    // ============ 5. CONFIGURE CONTRACTS ============
    console.log('═'.repeat(60));
    console.log('5️⃣  Configuring contracts...\n');

    // Set marketplace in NFT contract
    console.log('   Setting marketplace address in NFT contract...');
    try {
        await nftContract.call(
            'setMarketplace',
            new Args().addString(marketplaceAddress),
            { maxGas: BigInt(100_000_000) }
        );
        console.log('   ✅ Marketplace set\n');
    } catch (e) {
        console.log('   ⚠️  setMarketplace call failed (may need manual setup)\n');
    }

    await sleep(2000);

    // Fund staking pool
    console.log('   Funding staking pool with 2 MAS...');
    try {
        await stakingContract.call(
            'fundRewards',
            new Args(),
            { coins: Mas.fromString('2'), maxGas: BigInt(100_000_000) }
        );
        console.log('   ✅ Staking pool funded\n');
    } catch (e) {
        console.log('   ⚠️  fundRewards call failed (may need manual funding)\n');
    }

    // ============ SAVE DEPLOYMENT INFO ============
    const deploymentInfo = {
        network: 'buildnet',
        timestamp: new Date().toISOString(),
        deployer: account.address,
        contracts: {
            nft: nftAddress,
            staking: stakingAddress,
            marketplace: marketplaceAddress,
            breeding: breedingAddress,
        },
        explorer: {
            nft: `https://buildnet.massexplo.io/address/${nftAddress}`,
            staking: `https://buildnet.massexplo.io/address/${stakingAddress}`,
            marketplace: `https://buildnet.massexplo.io/address/${marketplaceAddress}`,
            breeding: `https://buildnet.massexplo.io/address/${breedingAddress}`,
        }
    };

    const deploymentsDir = path.join(process.cwd(), 'deployments');
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    fs.writeFileSync(
        path.join(deploymentsDir, 'all-contracts-buildnet.json'),
        JSON.stringify(deploymentInfo, null, 2)
    );

    // ============ SUMMARY ============
    console.log('═'.repeat(60));
    console.log('🎉 DEPLOYMENT COMPLETE!\n');
    console.log('Contract Addresses:');
    console.log('─'.repeat(60));
    console.log(`NFT Contract:         ${nftAddress}`);
    console.log(`Staking Contract:     ${stakingAddress}`);
    console.log(`Marketplace Contract: ${marketplaceAddress}`);
    console.log(`Breeding Contract:    ${breedingAddress}`);
    console.log('═'.repeat(60));

    console.log('\n📝 Update your frontend .env with:\n');
    console.log(`VITE_MASSA_NFT_CONTRACT=${nftAddress}`);
    console.log(`VITE_MASSA_STAKING_CONTRACT=${stakingAddress}`);
    console.log(`VITE_MASSA_MARKETPLACE_CONTRACT=${marketplaceAddress}`);
    console.log(`VITE_MASSA_BREEDING_CONTRACT=${breedingAddress}`);

    console.log('\n📁 Deployment info saved to deployments/all-contracts-buildnet.json');
}

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

main().catch(console.error);
