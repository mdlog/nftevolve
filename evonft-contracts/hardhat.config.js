require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
    solidity: {
        version: "0.8.20",
        settings: {
            optimizer: {
                enabled: true,
                runs: 200
            },
            viaIR: true
        }
    },
    networks: {
        hardhat: {
            chainId: 1337
        },
        amoy: {
            url: process.env.AMOY_RPC_URL || "https://polygon-amoy.drpc.org",
            accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            chainId: 80002,
            gasPrice: 30000000000, // 30 gwei
            timeout: 60000 // 60 seconds
        },
        polygon: {
            url: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com",
            accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            chainId: 137
        },
        // ============ MASSA NETWORKS ============
        massaBuildnet: {
            url: process.env.MASSA_BUILDNET_RPC || "https://buildnet.massa.net/api/v2",
            accounts: process.env.MASSA_PRIVATE_KEY ? [process.env.MASSA_PRIVATE_KEY] :
                process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            chainId: 77658366,
            timeout: 120000
        },
        massaMainnet: {
            url: process.env.MASSA_MAINNET_RPC || "https://mainnet.massa.net/api/v2",
            accounts: process.env.MASSA_PRIVATE_KEY ? [process.env.MASSA_PRIVATE_KEY] :
                process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            chainId: 77658377,
            timeout: 120000
        }
    },
    etherscan: {
        apiKey: process.env.POLYGONSCAN_API_KEY || "",
        customChains: [
            {
                network: "amoy",
                chainId: 80002,
                urls: {
                    apiURL: "https://api-amoy.polygonscan.com/api",
                    browserURL: "https://amoy.polygonscan.com"
                }
            }
        ]
    },
    sourcify: {
        enabled: false
    },
    paths: {
        sources: "./contracts",
        tests: "./test",
        cache: "./cache",
        artifacts: "./artifacts"
    }
};
