/**
 * Deploy EvoNFT Contracts to Massa Network
 * 
 * Usage: node scripts/deploy.js
 */

const fs = require('fs');
const path = require('path');

async function main() {
    console.log('🚀 Deploying EvoNFT to Massa Network...\n');

    // Dynamic import for ESM
    const { Account, SmartContract, Args, Mas } = await import('@massalabs/massa-web3');

    const PRIVATE_KEY = process.env.MASSA_PRIVATE_KEY || 'S1ri6yXn9BWUDNEaiv3G61LKoH6wSHrxbSxdmFaauY5a1jCFyDM';
    const BUILDNET_URL = 'https://buildnet.massa.net/api/v2';

    try {
        // Create account
        console.log('🔑 Creating account...');
        const account = await Account.fromSecretKey(PRIVATE_KEY);
        console.log(`👤 Address: ${account.address}\n`);

        // Read compiled WASM
        const wasmPath = path.join(__dirname, '../build/release.wasm');

        if (!fs.existsSync(wasmPath)) {
            console.error('❌ WASM file not found!');
            console.log('   Run: npm run build');
            process.exit(1);
        }

        const wasmBytes = fs.readFileSync(wasmPath);
        console.log(`📦 WASM size: ${wasmBytes.length} bytes`);

        // Deploy contract
        console.log('\n📤 Deploying contract...');

        // Constructor arguments
        const constructorArgs = new Args()
            .addString('EvoNFT')           // name
            .addString('ENFT')             // symbol
            .addString(account.address);   // aiSigner (use deployer for now)

        const deployResult = await SmartContract.deploy(
            account,
            wasmBytes,
            constructorArgs.serialize(),
            {
                maxGas: BigInt(100_000_000),
                maxCoins: Mas.fromString('1'), // 1 MAS for storage
            }
        );

        console.log(`✅ Contract deployed!`);
        console.log(`📍 Address: ${deployResult.address}`);
        console.log(`🔗 TX: ${deployResult.operationId}`);

        // Save deployment info
        const deploymentInfo = {
            network: 'buildnet',
            address: deployResult.address,
            operationId: deployResult.operationId,
            deployer: account.address,
            timestamp: new Date().toISOString()
        };

        const deploymentPath = path.join(__dirname, '../deployments');
        if (!fs.existsSync(deploymentPath)) {
            fs.mkdirSync(deploymentPath, { recursive: true });
        }

        fs.writeFileSync(
            path.join(deploymentPath, 'buildnet.json'),
            JSON.stringify(deploymentInfo, null, 2)
        );

        console.log('\n📝 Deployment info saved to deployments/buildnet.json');

        console.log('\n🎉 Deployment complete!');
        console.log('\nNext steps:');
        console.log('1. Update frontend with contract address');
        console.log('2. Test contract functions');
        console.log('3. Deploy Staking and Marketplace contracts');

    } catch (error) {
        console.error('❌ Deployment failed:', error.message);
        console.error(error);
    }
}

main();
