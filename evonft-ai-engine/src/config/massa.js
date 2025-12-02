/**
 * Massa Network Configuration for AI Engine
 */

export const MASSA_CONFIG = {
    // Network settings
    BUILDNET: {
        rpcUrl: 'https://buildnet.massa.net/api/v2',
        chainId: 77658366,
        name: 'Massa Buildnet'
    },
    MAINNET: {
        rpcUrl: 'https://mainnet.massa.net/api/v2',
        chainId: 77658377,
        name: 'Massa Mainnet'
    },

    // Current network from env
    getCurrentNetwork() {
        const chainId = parseInt(process.env.CHAIN_ID || '77658366');
        return chainId === 77658377 ? this.MAINNET : this.BUILDNET;
    },

    // EIP-712 Domain for Massa
    getEIP712Domain(contractAddress) {
        const network = this.getCurrentNetwork();
        return {
            name: 'EvoNFT',
            version: '1',
            chainId: network.chainId,
            verifyingContract: contractAddress
        };
    },

    // Massa-specific: Autonomous SC support
    autonomousSC: {
        enabled: process.env.ENABLE_AUTONOMOUS_EVOLUTION === 'true',
        // In Massa, SCs can self-execute without external triggers
        // This could replace the need for AI Engine to trigger evolutions
    }
};

export default MASSA_CONFIG;
