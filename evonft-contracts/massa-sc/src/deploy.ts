/**
 * Deploy EvoNFT to Massa Buildnet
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
  console.log('🚀 Deploying EvoNFT to Massa Buildnet...\n');

  // Create account from env
  const account = await Account.fromEnv();
  console.log(`👤 Deployer: ${account.address}`);

  // Create provider
  const provider = JsonRpcProvider.buildnet(account);

  // Check balance (skip if API not available)
  try {
    const addresses = await provider.getAddresses([account.address]);
    if (addresses && addresses.length > 0) {
      const balanceMAS = Number(addresses[0].final_balance) / 1e9;
      console.log(`💰 Balance: ${balanceMAS.toFixed(4)} MAS\n`);
      if (balanceMAS < 1) {
        console.log('⚠️  Low balance! Get test MAS from: https://buildnet.massa.net\n');
      }
    }
  } catch (e) {
    console.log('💰 Balance: (checking skipped)\n');
  }

  // Get bytecode
  console.log('📦 Loading contract bytecode...');
  const byteCode = getScByteCode('build', 'main.wasm');
  console.log(`   Size: ${byteCode.length} bytes`);

  // Constructor arguments
  const name = 'EvoNFT';
  const symbol = 'ENFT';
  const aiSigner = account.address; // Use deployer as AI signer for now

  const constructorArgs = new Args()
    .addString(name)
    .addString(symbol)
    .addString(aiSigner);

  console.log(`\n📝 Constructor args:`);
  console.log(`   Name: ${name}`);
  console.log(`   Symbol: ${symbol}`);
  console.log(`   AI Signer: ${aiSigner}`);

  // Deploy with max allowed gas (3,980,167,295 is max)
  const maxGas = BigInt(3_900_000_000);
  console.log('\n📤 Deploying contract...');
  console.log(`   Gas limit: ${maxGas.toString()}`);
  console.log('   Coins: 10 MAS for storage');

  const contract = await SmartContract.deploy(
    provider,
    byteCode,
    constructorArgs,
    {
      coins: Mas.fromString('10'), // 10 MAS for storage
      maxGas: maxGas,
    },
  );

  console.log('\n✅ Contract deployed!');
  console.log(`📍 Address: ${contract.address}`);

  // Get events
  const events = await provider.getEvents({
    smartContractAddress: contract.address,
  });

  console.log('\n📋 Events:');
  for (const event of events) {
    console.log(`   ${event.data}`);
  }

  // Save deployment info
  const deploymentInfo = {
    network: 'buildnet',
    address: contract.address,
    deployer: account.address,
    name: name,
    symbol: symbol,
    timestamp: new Date().toISOString(),
  };

  const deploymentsDir = path.join(process.cwd(), 'deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(deploymentsDir, 'evonft-buildnet.json'),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log('\n📝 Deployment info saved to deployments/evonft-buildnet.json');

  console.log('\n' + '='.repeat(50));
  console.log('🎉 DEPLOYMENT COMPLETE!');
  console.log('='.repeat(50));
  console.log(`
Contract Address: ${contract.address}

Next Steps:
1. Update frontend .env with contract address
2. Test mint function
3. Deploy Staking and Marketplace contracts

Explorer: https://buildnet.massexplo.io/address/${contract.address}
  `);
}

main().catch(console.error);
