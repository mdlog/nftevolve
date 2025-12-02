/**
 * Test EvoNFT Contract on Massa Buildnet
 */

import 'dotenv/config';
import {
    Account,
    Args,
    Mas,
    SmartContract,
    JsonRpcProvider,
    bytesToStr,
    bytesToU64,
} from '@massalabs/massa-web3';

const CONTRACT_ADDRESS = 'AS1wKhrsY7Ktmp5MqtnXg2BvZddHDfxMPy3hxmdetXPSsbQLZJJp';

async function main() {
    console.log('🧪 Testing EvoNFT Contract on Massa Buildnet\n');
    console.log(`📍 Contract: ${CONTRACT_ADDRESS}\n`);

    const account = await Account.fromEnv();
    const provider = JsonRpcProvider.buildnet(account);

    console.log(`👤 Tester: ${account.address}\n`);

    // Create contract instance
    const contract = new SmartContract(provider, CONTRACT_ADDRESS);

    // ============ READ TESTS ============
    console.log('📖 Reading contract data...\n');

    try {
        // Get name
        const nameResult = await contract.read('name', new Args());
        console.log(`   Name: ${bytesToStr(nameResult.value)}`);

        // Get symbol
        const symbolResult = await contract.read('symbol', new Args());
        console.log(`   Symbol: ${bytesToStr(symbolResult.value)}`);

        // Get total minted
        const totalResult = await contract.read('totalMinted', new Args());
        console.log(`   Total Minted: ${bytesToU64(totalResult.value)}`);

        // Get max supply
        const maxResult = await contract.read('maxSupply', new Args());
        console.log(`   Max Supply: ${bytesToU64(maxResult.value)}`);

        // Get mint price
        const priceResult = await contract.read('mintPrice', new Args());
        const priceNano = bytesToU64(priceResult.value);
        console.log(`   Mint Price: ${Number(priceNano) / 1e9} MAS`);

    } catch (e: any) {
        console.error('❌ Read error:', e.message);
    }

    // ============ MINT TEST ============
    console.log('\n🎨 Testing mint function...\n');

    try {
        const mintArgs = new Args()
            .addString(account.address) // to
            .addString('ipfs://QmTest123'); // uri

        console.log('   Minting NFT...');
        const mintResult = await contract.call('mint', mintArgs, {
            coins: Mas.fromString('0.2'), // 0.2 MAS (0.1 mint + 0.1 extra)
            maxGas: BigInt(500_000_000),
        });

        console.log(`   ✅ Mint TX: ${mintResult.id}`);

        // Wait for confirmation
        console.log('   Waiting for confirmation...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Check new total
        const newTotalResult = await contract.read('totalMinted', new Args());
        console.log(`   New Total Minted: ${bytesToU64(newTotalResult.value)}`);

        // Get token owner
        const ownerArgs = new Args().addU64(BigInt(0)); // Token ID 0
        const ownerResult = await contract.read('ownerOf', ownerArgs);
        console.log(`   Token #0 Owner: ${bytesToStr(ownerResult.value)}`);

    } catch (e: any) {
        console.error('❌ Mint error:', e.message);
    }

    // ============ BALANCE TEST ============
    console.log('\n💰 Checking balance...\n');

    try {
        const balanceArgs = new Args().addString(account.address);
        const balanceResult = await contract.read('balanceOf', balanceArgs);
        console.log(`   NFT Balance: ${bytesToU64(balanceResult.value)}`);
    } catch (e: any) {
        console.error('❌ Balance error:', e.message);
    }

    console.log('\n✅ Tests completed!');
    console.log(`\n🔗 View on Explorer: https://buildnet.massexplo.io/address/${CONTRACT_ADDRESS}`);
}

main().catch(console.error);
