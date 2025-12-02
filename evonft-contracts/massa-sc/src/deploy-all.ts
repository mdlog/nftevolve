/**
 * Deploy All EvoNFT Contracts to Massa Buildnet
 * 
 * This script deploys:
 * 1. EvolvableNFT (main NFT contract)
 * 2. StakingPool
 * 3. Marketplace
 * 4. BreedingLab
 * 
 * Then configures them to work together.
 */

import {
    Account,
    Web3Provider,
    Args,
    SmartContract,
    Mas,
    BUILDNET_CHAIN_ID,
} from '@massalabs/massa-web3';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

const BUILDNET_URL = 'https://buildnet.massa.net/api/v2';

async function main() {
    console.log('🚀 EvoNFT Contracts Deployment to Massa Buildnet\n');

    // Load private key
    const secretKey = process.env.MASSA_PRIVATE_KEY;
    if (!secretKey) {
        throw new Error('MASSA_PRIVATE_KEY not found in .env');
    }

    // Create account and provider
    const account = await Account.fromEnv();
    const provider = Web3Provider.buildnet(account);

    console.log('📍 Deployer address:', account.address.toString());

    // Check balance
    const balance = await provider.balance(true);
    console.log('💰 Balance:', Mas.toString(balance), 'MAS\n');

    if (balance < Mas.fromString('10')) {
        throw new Error('Insufficient balance. Need at least 10 MAS for deployment.');
    }

    // Load WASM files
    const buildDir = path.join(__dirname, '..', 'build');

    const nftWasm = fs.readFileSync(path.join(buildDir, 'main.wasm'));
    const stakingWasm = fs.readFileSync(path.join(buildDir, 'StakingPool.wasm'));
    const marketplaceWasm = fs.readFileSync(path.join(buildDir, 'Marketplace.wasm'));
    const breedingWasm = fs.readFileSync(path.join(buildDir, 'BreedingLab.wasm'));

    console.log('📦 WASM files loaded\n');

    // ============ DEPLOY NFT CONTRACT ============
    console.log('1️⃣ Deploying EvolvableNFT...');

    const nftArgs = new Args()
        .addString('EvoNFT')           // name
        .addString('EVONFT')           // symbol
        .addString(account.address.toString()); // aiSigner (owner for now)

    const nftContract = await SmartContract.deploy(
        provider,
        nftWasm,
        nftArgs,
        { coins: Mas.fromString('1') }
    );

    const nftAddress = nftContract.address.toString();
    console.log('✅ EvolvableNFT deployed at:', nftAddress, '\n');

    // ============ DEPLOY STAKING CONTRACT ============
    console.log('2️⃣ Deploying StakingPool...');

    const stakingArgs = new Args()
        .addString(nftAddress); // nftContract

    const stakingContract = await SmartContract.deploy(
        provider,
        stakingWasm,
        stakingArgs,
        { coins: Mas.fromString('1') }
    );

    const stakingAddress = stakingContract.address.toString();
    console.log('✅ StakingPool deployed at:', stakingAddress, '\n');

    // ============ DEPLOY MARKETPLACE CONTRACT ============
    console.log('3️⃣ Deploying Marketplace...');

    const marketplaceArgs = new Args()
        .addString(nftAddress); // nftContract

    const marketplaceContract = await SmartContract.deploy(
        provider,
        marketplaceWasm,
        marketplaceArgs,
        { coins: Mas.fromString('1') }
    );

    const marketplaceAddress = marketplaceContract.address.toString();
    console.log('✅ Marketplace deployed at:', marketplaceAddress, '\n');

    // ============ DEPLOY BREEDING CONTRACT ============
    console.log('4️⃣ Deploying BreedingLab...');

    const breedingArgs = new Args()
        .addString(nftAddress); // nftContract

    const breedingContract = await SmartContract.deploy(
        provider,
        breedingWasm,
        breedingArgs,
        { coins: Mas.fromString('1') }
    );

    const breedingAddress = breedingContract.address.toString();
    console.log('✅ BreedingLab deployed at:', breedingAddress, '\n');

    // ============ CONFIGURE CONTRACTS ============
    console.log('5️⃣ Configuring contracts...\n');

    // Set marketplace address in NFT contract
    console.log('   Setting marketplace in NFT contract...');
    await nftContract.call('setMarketplace', new Args().addString(marketplaceAddress));
    console.log('   ✅ Marketplace set\n');

    // Fund staking pool with some MAS for rewards
    console.log('   Funding staking pool...');
    await stakingContract.call('fundRewards', new Args(), { coins: Mas.fromString('1') });
    console.log('   ✅ Staking pool funded with 1 MAS\n');

    // ============ SUMMARY ============
    console.log('═══════════════════════════════════════════════════════');
    console.log('🎉 DEPLOYMENT COMPLETE!\n');
    console.log('Contract Addresses:');
    console.log('───────────────────────────────────────────────────────');
    console.log(`NFT Contract:         ${nftAddress}`);
    console.log(`Staking Contract:     ${stakingAddress}`);
    console.log(`Marketplace Contract: ${marketplaceAddress}`);
    console.log(`Breeding Contract:    ${breedingAddress}`);
    console.log('═══════════════════════════════════════════════════════\n');

    // Save to file
    const deploymentInfo = {
        network: 'buildnet',
        timestamp: new Date().toISOString(),
        deployer: account.address.toString(),
        contracts: {
            nft: nftAddress,
            staking: stakingAddress,
            marketplace: marketplaceAddress,
            breeding: breedingAddress,
        }
    };

    fs.writeFileSync(
        path.join(__dirname, '..', 'deployments', 'buildnet-latest.json'),
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log('📝 Deployment info saved to deployments/buildnet-latest.json');
    console.log('\n🔧 Update your frontend .env with these addresses!');
}

main().catch(console.error);
