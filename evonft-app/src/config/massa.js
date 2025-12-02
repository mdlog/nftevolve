/**
 * Massa Network Configuration
 * For EvoNFT Migration from Polygon
 */

// Massa Network Details
export const MASSA_NETWORKS = {
    MAINNET: {
        chainId: 77658377,
        chainIdHex: '0x4A11D89',
        name: 'Massa Mainnet',
        rpcUrl: 'https://mainnet.massa.net/api/v2',
        blockExplorer: 'https://massexplo.io',
        nativeCurrency: {
            name: 'Massa',
            symbol: 'MAS',
            decimals: 9 // Massa uses 9 decimals
        }
    },
    BUILDNET: {
        chainId: 77658366,
        chainIdHex: '0x4A11D7E',
        name: 'Massa Buildnet',
        rpcUrl: 'https://buildnet.massa.net/api/v2',
        blockExplorer: 'https://buildnet.massexplo.io',
        nativeCurrency: {
            name: 'Massa',
            symbol: 'MAS',
            decimals: 9
        },
        faucet: 'https://buildnet.massa.net'
    }
};

// Current Network (use BUILDNET for testing)
export const CURRENT_MASSA_NETWORK = MASSA_NETWORKS.BUILDNET;

// Contract Addresses (DEPLOYED TO MASSA BUILDNET!)
export const MASSA_CONTRACTS = {
    NFT_CONTRACT: import.meta.env.VITE_MASSA_NFT_CONTRACT || 'AS1kNZRFCnDy6xiGCELsUEqxcjUoqusf36YSYZAnHZEMbCkHoqbo',
    STAKING_CONTRACT: import.meta.env.VITE_MASSA_STAKING_CONTRACT || 'AS12CRMQDowXEUBeDDP4TSyfoLwg9G23pS7jjqq1u5LE9J4d1j5C5',
    MARKETPLACE_CONTRACT: import.meta.env.VITE_MASSA_MARKETPLACE_CONTRACT || 'AS12e2A4emZgA1WKogwy4ntbE9KmkiwteiZr7FPYpGDYzmZTdCQtb',
    BREEDING_CONTRACT: import.meta.env.VITE_MASSA_BREEDING_CONTRACT || 'AS12LjQw9wx1H5StYbSYUgthHasnewfrpEBMFSUAJ9wtjUhRz794X'
};

// Massa-specific configurations
export const MASSA_CONFIG = {
    // Massa uses different gas model
    maxGas: 100000000n, // Max gas for operations

    // Massa storage costs
    storageCostPerByte: 100000n, // nanoMAS per byte

    // Autonomous SC settings (unique to Massa!)
    autonomousEnabled: true,

    // Evolution can be autonomous in Massa
    evolutionAutoTrigger: true,
    evolutionCheckInterval: 86400, // 24 hours in seconds
};

/**
 * Helper: Convert MATIC amounts to MAS
 * Note: This is for reference only, actual conversion depends on market rate
 */
export function maticToMas(maticAmount, exchangeRate = 1) {
    // Massa uses 9 decimals, Polygon uses 18
    // This is a simplified conversion
    return maticAmount * exchangeRate;
}

/**
 * Helper: Format MAS amount for display
 */
export function formatMAS(nanoMAS) {
    const mas = Number(nanoMAS) / 1e9;
    return mas.toFixed(4) + ' MAS';
}

/**
 * Helper: Parse MAS to nanoMAS
 */
export function parseMASTonanoMAS(mas) {
    return BigInt(Math.floor(mas * 1e9));
}

/**
 * Add Massa network to wallet
 */
export async function addMassaNetwork(network = CURRENT_MASSA_NETWORK) {
    if (!window.ethereum) {
        throw new Error('No wallet detected');
    }

    try {
        await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
                chainId: network.chainIdHex,
                chainName: network.name,
                nativeCurrency: network.nativeCurrency,
                rpcUrls: [network.rpcUrl],
                blockExplorerUrls: [network.blockExplorer]
            }]
        });
        return true;
    } catch (error) {
        console.error('Error adding Massa network:', error);
        throw error;
    }
}

/**
 * Switch to Massa network
 */
export async function switchToMassa(network = CURRENT_MASSA_NETWORK) {
    if (!window.ethereum) {
        throw new Error('No wallet detected');
    }

    try {
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: network.chainIdHex }]
        });
    } catch (error) {
        // If network not added, add it
        if (error.code === 4902) {
            await addMassaNetwork(network);
        } else {
            throw error;
        }
    }
}

/**
 * Get Massa explorer URL
 */
export function getMassaExplorerUrl(type, value, network = CURRENT_MASSA_NETWORK) {
    const base = network.blockExplorer;
    switch (type) {
        case 'tx':
        case 'operation':
            return `${base}/operation/${value}`;
        case 'address':
            return `${base}/address/${value}`;
        case 'block':
            return `${base}/block/${value}`;
        default:
            return base;
    }
}

/**
 * Massa-specific: Check if autonomous SC is available
 * This is a unique Massa feature!
 */
export function isAutonomousSCSupported() {
    return MASSA_CONFIG.autonomousEnabled;
}

/**
 * Price configuration for Massa (in MAS)
 * Adjusted from original MATIC prices
 */
export const MASSA_PRICES = {
    MINT_PRICE: 0.1,        // Was 0.01 MATIC
    FEED_PRICE: 0.01,       // Was 0.001 MATIC
    TRAIN_PRICE: 0.02,      // Was 0.002 MATIC
    BREEDING_FEE: 0.1,      // Was 0.01 MATIC
    MARKETPLACE_FEE: 250,   // 2.5% (same as before)
};

export default {
    MASSA_NETWORKS,
    CURRENT_MASSA_NETWORK,
    MASSA_CONTRACTS,
    MASSA_CONFIG,
    MASSA_PRICES,
    addMassaNetwork,
    switchToMassa,
    getMassaExplorerUrl,
    formatMAS,
    parseMASTonanoMAS,
    maticToMas,
    isAutonomousSCSupported
};
