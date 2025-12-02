/**
 * Deploy EvoNFT Contracts to Massa Network
 * 
 * Usage:
 *   npx hardhat run scripts/deployToMassa.js --network massaBuildnet
 *   npx hardhat run scripts/deployToMassa.js --network massaMainnet
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("🚀 Deploying EvoNFT to Massa Network...\n");

    // Get network info
    const network = hre.network.name;
    const chainId = hre.network.config.chainId;

    console.log(`📡 Network: ${network}`);
    console.log(`🔗 Chain ID: ${chainId}`);

    // Validate network
    if (!network.includes('massa')) {
        console.error("❌ This script is for Massa networks only!");
        console.error("   Use: --network massaBuildnet or --network massaMainnet");
        process.exit(1);
    }

    // Get deployer
    const [deployer] = await hre.ethers.getSigners();
    console.log(`👤 Deployer: ${deployer.address}`);

    // Check balance
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log(`💰 Balance: ${hre.ethers.formatEther(balance)} MAS\n`);

    if (balance === 0n) {
        console.error("❌ No MAS balance! Get test MAS from https://buildnet.massa.net");
        process.exit(1);
    }

    // AI Signer address (update this!)
    const AI_SIGNER = process.env.MASSA_AI_SIGNER_ADDRESS || deployer.address;
    console.log(`🤖 AI Signer: ${AI_SIGNER}\n`);

    // ============ DEPLOY CONTRACTS ============

    const deployedContracts = {};

    // 1. Deploy EvolvableNFT
    console.log("📦 Deploying EvolvableNFT...");
    const EvolvableNFT = await hre.ethers.getContractFactory("EvolvableNFT");
    const nft = await EvolvableNFT.deploy("EvoNFT", "ENFT", AI_SIGNER);
    await nft.waitForDeployment();
    const nftAddress = await nft.getAddress();
    console.log(`   ✅ EvolvableNFT: ${nftAddress}`);
    deployedContracts.NFT = nftAddress;

    // 2. Deploy StakingPool
    console.log("📦 Deploying StakingPool...");
    const StakingPool = await hre.ethers.getContractFactory("StakingPool");
    const staking = await StakingPool.deploy(nftAddress);
    await staking.waitForDeployment();
    const stakingAddress = await staking.getAddress();
    console.log(`   ✅ StakingPool: ${stakingAddress}`);
    deployedContracts.STAKING = stakingAddress;

    // 3. Deploy NFTBreeding
    console.log("📦 Deploying NFTBreeding...");
    const NFTBreeding = await hre.ethers.getContractFactory("NFTBreeding");
    const breeding = await NFTBreeding.deploy(nftAddress);
    await breeding.waitForDeployment();
    const breedingAddress = await breeding.getAddress();
    console.log(`   ✅ NFTBreeding: ${breedingAddress}`);
    deployedContracts.BREEDING = breedingAddress;

    // 4. Deploy NFTMarketplace
    console.log("📦 Deploying NFTMarketplace...");
    const NFTMarketplace = await hre.ethers.getContractFactory("NFTMarketplace");
    const marketplace = await NFTMarketplace.deploy(nftAddress);
    await marketplace.waitForDeployment();
    const marketplaceAddress = await marketplace.getAddress();
    console.log(`   ✅ NFTMarketplace: ${marketplaceAddress}`);
    deployedContracts.MARKETPLACE = marketplaceAddress;

    // ============ SAVE DEPLOYMENT INFO ============

    console.log("\n📝 Saving deployment info...");

    const deploymentInfo = {
        network: network,
        chainId: chainId,
        deployer: deployer.address,
        aiSigner: AI_SIGNER,
        timestamp: new Date().toISOString(),
        contracts: deployedContracts
    };

    // Save to file
    const deploymentsDir = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const filename = `massa-${network}-${Date.now()}.json`;
    fs.writeFileSync(
        path.join(deploymentsDir, filename),
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log(`   ✅ Saved to deployments/${filename}`);

    // ============ SUMMARY ============

    console.log("\n" + "=".repeat(60));
    console.log("🎉 DEPLOYMENT COMPLETE!");
    console.log("=".repeat(60));
    console.log(`
Network: ${network} (Chain ID: ${chainId})

Contract Addresses:
  NFT:         ${nftAddress}
  Staking:     ${stakingAddress}
  Breeding:    ${breedingAddress}
  Marketplace: ${marketplaceAddress}

Next Steps:
1. Update evonft-app/.env with new addresses
2. Update evonft-ai-engine/.env with new addresses
3. Fund StakingPool with MAS for rewards
4. Test all functions on ${network}

Explorer: https://${network === 'massaMainnet' ? '' : 'buildnet.'}massexplo.io
    `);

    // ============ GENERATE ENV FILE ============

    const envContent = `
# Massa ${network} Deployment - ${new Date().toISOString()}
VITE_NFT_CONTRACT=${nftAddress}
VITE_STAKING_CONTRACT=${stakingAddress}
VITE_BREEDING_CONTRACT=${breedingAddress}
VITE_MARKETPLACE_CONTRACT=${marketplaceAddress}
VITE_CHAIN_ID=${chainId}
VITE_NETWORK_NAME=${network === 'massaMainnet' ? 'Massa Mainnet' : 'Massa Buildnet'}
VITE_RPC_URL=${network === 'massaMainnet' ? 'https://mainnet.massa.net/api/v2' : 'https://buildnet.massa.net/api/v2'}
VITE_BLOCK_EXPLORER=${network === 'massaMainnet' ? 'https://massexplo.io' : 'https://buildnet.massexplo.io'}
`;

    fs.writeFileSync(
        path.join(deploymentsDir, `massa-${network}.env`),
        envContent.trim()
    );
    console.log(`   ✅ Generated deployments/massa-${network}.env`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });
