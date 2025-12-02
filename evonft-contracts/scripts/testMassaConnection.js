/**
 * Test Massa Network Connection
 * Usage: npx hardhat run scripts/testMassaConnection.js --network massaBuildnet
 */

const hre = require("hardhat");

async function main() {
    console.log("🔍 Testing Massa Network Connection...\n");

    try {
        // Get network info
        const network = hre.network.name;
        const chainId = hre.network.config.chainId;

        console.log(`📡 Network: ${network}`);
        console.log(`🔗 Chain ID: ${chainId}`);
        console.log(`🌐 RPC URL: ${hre.network.config.url}`);

        // Get deployer
        const [deployer] = await hre.ethers.getSigners();
        console.log(`\n👤 Deployer Address: ${deployer.address}`);

        // Check balance
        const balance = await hre.ethers.provider.getBalance(deployer.address);
        const balanceInEther = hre.ethers.formatEther(balance);
        console.log(`💰 Balance: ${balanceInEther} MAS`);

        // Get block number
        const blockNumber = await hre.ethers.provider.getBlockNumber();
        console.log(`📦 Current Block: ${blockNumber}`);

        // Check if we have enough balance
        if (balance === 0n) {
            console.log("\n⚠️  WARNING: No MAS balance!");
            console.log("   Get test MAS from: https://buildnet.massa.net");
        } else {
            console.log("\n✅ Connection successful! Ready to deploy.");
        }

    } catch (error) {
        console.error("\n❌ Connection failed:", error.message);

        if (error.message.includes("could not detect network")) {
            console.log("\n💡 Possible issues:");
            console.log("   - Massa Buildnet RPC might be down");
            console.log("   - Network configuration incorrect");
            console.log("   - Try: https://buildnet.massa.net/api/v2");
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
