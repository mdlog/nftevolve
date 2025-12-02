/**
 * Hardhat Configuration for Massa Network
 * 
 * Note: Massa has its own tooling, but for EVM-compatible deployment,
 * we can use Hardhat with some modifications.
 * 
 * For native Massa deployment, use @massalabs/massa-sc-toolkit instead.
 */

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
        // Local development
        hardhat: {
            chainId: 1337
        },

        // ============ POLYGON NETWORKS (Original) ============
        amoy: {
            url: process.env.AMOY_RPC_URL || "https://polygon-amoy.drpc.org",
            accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            chainId: 80002,
            gasPrice: 30000000000,
            timeout: 60000
        },
        polygon: {
            url: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com",
            accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            chainId: 137
        },

        // ============ MASSA NETWORKS (New) ============

        /**
         * Massa Buildnet (Testnet)
         * - Get test MAS from: https://buildnet.massa.net
         * - Explorer: https://buildnet.massexplo.io
         */
        massaBuildnet: {
            url: process.env.MASSA_BUILDNET_RPC || "https://buildnet.massa.net/api/v2",
            accounts: process.env.MASSA_PRIVATE_KEY ? [process.env.MASSA_PRIVATE_KEY] : [],
            chainId: 77658366,
            // Massa-specific settings
            timeout: 120000, // Massa might need longer timeout
            // Note: Gas model is different in Massa
        },

        /**
         * Massa Mainnet
         * - Explorer: https://massexplo.io
         */
        massaMainnet: {
            url: process.env.MASSA_MAINNET_RPC || "https://mainnet.massa.net/api/v2",
            accounts: process.env.MASSA_PRIVATE_KEY ? [process.env.MASSA_PRIVATE_KEY] : [],
            chainId: 77658377,
            timeout: 120000,
        }
    },

    etherscan: {
        apiKey: {
            // Polygon
            polygon: process.env.POLYGONSCAN_API_KEY || "",
            amoy: process.env.POLYGONSCAN_API_KEY || "",
            // Massa (if they have verification service)
            massaBuildnet: process.env.MASSA_API_KEY || "",
            massaMainnet: process.env.MASSA_API_KEY || "",
        },
        customChains: [
            {
                network: "amoy",
                chainId: 80002,
                urls: {
                    apiURL: "https://api-amoy.polygonscan.com/api",
                    browserURL: "https://amoy.polygonscan.com"
                }
            },
            {
                network: "massaBuildnet",
                chainId: 77658366,
                urls: {
                    apiURL: "https://buildnet.massexplo.io/api", // Check actual API
                    browserURL: "https://buildnet.massexplo.io"
                }
            },
            {
                network: "massaMainnet",
                chainId: 77658377,
                urls: {
                    apiURL: "https://massexplo.io/api", // Check actual API
                    browserURL: "https://massexplo.io"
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

/**
 * DEPLOYMENT COMMANDS:
 * 
 * # Deploy to Massa Buildnet (Testnet)
 * npx hardhat run scripts/deployAll.js --network massaBuildnet
 * 
 * # Deploy to Massa Mainnet
 * npx hardhat run scripts/deployAll.js --network massaMainnet
 * 
 * # Verify on Massa (if supported)
 * npx hardhat verify --network massaBuildnet <CONTRACT_ADDRESS>
 */
