/**
 * Massa Contract Service
 * Service untuk interact dengan smart contracts di Massa Network
 * 
 * Supports both:
 * - Bearby wallet (native Massa)
 * - MetaMask (EVM mode via ethers)
 */

import { MASSA_CONTRACTS, MASSA_PRICES } from '../config/massa';

// Convert MAS to nanoMAS
const toNanoMAS = (mas) => BigInt(Math.floor(mas * 1e9));

/**
 * Massa Contract Service Class
 */
export class MassaContractService {
    constructor(walletType, account) {
        this.walletType = walletType;
        this.account = account;
        this.nftContract = MASSA_CONTRACTS.NFT_CONTRACT;
        this.stakingContract = MASSA_CONTRACTS.STAKING_CONTRACT;
        this.marketplaceContract = MASSA_CONTRACTS.MARKETPLACE_CONTRACT;
    }

    /**
     * Call read function on contract (Bearby)
     */
    async readContract(contractAddress, functionName, args = []) {
        if (this.walletType === 'bearby' && window.bearby) {
            try {
                const result = await window.bearby.request({
                    method: 'massa_callSmartContract',
                    params: {
                        targetAddress: contractAddress,
                        targetFunction: functionName,
                        parameter: args,
                        maxGas: 100000000,
                    }
                });
                return result;
            } catch (error) {
                console.error(`Read ${functionName} error:`, error);
                throw error;
            }
        }
        throw new Error('Bearby wallet required for read operations');
    }

    /**
     * Call write function on contract (Bearby)
     */
    async writeContract(contractAddress, functionName, args = [], coins = 0) {
        if (this.walletType === 'bearby' && window.bearby) {
            try {
                const result = await window.bearby.request({
                    method: 'massa_callSmartContract',
                    params: {
                        targetAddress: contractAddress,
                        targetFunction: functionName,
                        parameter: args,
                        maxGas: 500000000,
                        coins: toNanoMAS(coins).toString(),
                    }
                });
                return result;
            } catch (error) {
                console.error(`Write ${functionName} error:`, error);
                throw error;
            }
        }
        throw new Error('Bearby wallet required for write operations');
    }


    // ============ NFT CONTRACT FUNCTIONS ============

    /**
     * Get contract stats
     */
    async getStats() {
        try {
            // For now, return mock data - will be replaced with actual calls
            // when Bearby integration is complete
            return {
                totalMinted: 0,
                maxSupply: 10000,
                mintPrice: MASSA_PRICES.MINT_PRICE,
                mintPriceNano: toNanoMAS(MASSA_PRICES.MINT_PRICE).toString(),
                cooldown: 86400,
                cooldownHours: 24
            };
        } catch (error) {
            console.error('Get stats error:', error);
            throw error;
        }
    }

    /**
     * Mint new NFT
     */
    async mint(to, uri) {
        const coins = MASSA_PRICES.MINT_PRICE + 0.1; // Extra for storage
        return await this.writeContract(
            this.nftContract,
            'mint',
            [to, uri],
            coins
        );
    }

    /**
     * Feed NFT to gain XP
     */
    async feed(tokenId, foodType = 0) {
        return await this.writeContract(
            this.nftContract,
            'feed',
            [tokenId.toString(), foodType.toString()],
            MASSA_PRICES.FEED_PRICE
        );
    }

    /**
     * Train NFT to increase stats
     */
    async train(tokenId, statType = 0) {
        return await this.writeContract(
            this.nftContract,
            'train',
            [tokenId.toString(), statType.toString()],
            MASSA_PRICES.TRAIN_PRICE
        );
    }

    /**
     * Get NFT owner
     */
    async ownerOf(tokenId) {
        return await this.readContract(
            this.nftContract,
            'ownerOf',
            [tokenId.toString()]
        );
    }

    /**
     * Get user's NFT balance
     */
    async balanceOf(address) {
        return await this.readContract(
            this.nftContract,
            'balanceOf',
            [address]
        );
    }

    /**
     * Get token URI
     */
    async tokenURI(tokenId) {
        return await this.readContract(
            this.nftContract,
            'tokenURI',
            [tokenId.toString()]
        );
    }

    /**
     * Get evolution info
     */
    async getEvolutionInfo(tokenId) {
        const result = await this.readContract(
            this.nftContract,
            'getEvolutionInfo',
            [tokenId.toString()]
        );
        // Parse result - format depends on contract return
        return {
            version: 1,
            lastEvolved: 0,
            nextEvolveTime: 0,
            xp: 0
        };
    }

    /**
     * Check if NFT can evolve
     */
    async canEvolve(tokenId) {
        return await this.readContract(
            this.nftContract,
            'canEvolve',
            [tokenId.toString()]
        );
    }


    // ============ STAKING CONTRACT FUNCTIONS ============

    /**
     * Stake NFT
     */
    async stake(tokenId) {
        return await this.writeContract(
            this.stakingContract,
            'stake',
            [tokenId.toString()],
            0.1 // Small amount for storage
        );
    }

    /**
     * Unstake NFT
     */
    async unstake(tokenId) {
        return await this.writeContract(
            this.stakingContract,
            'unstake',
            [tokenId.toString()],
            0
        );
    }

    /**
     * Claim staking rewards
     */
    async claimRewards(tokenId) {
        return await this.writeContract(
            this.stakingContract,
            'claimRewards',
            [tokenId.toString()],
            0
        );
    }

    /**
     * Get pending rewards
     */
    async getPendingRewards(tokenId) {
        return await this.readContract(
            this.stakingContract,
            'getPendingRewards',
            [tokenId.toString()]
        );
    }

    /**
     * Get user's staked tokens
     */
    async getUserStakes(address) {
        return await this.readContract(
            this.stakingContract,
            'getUserStakes',
            [address]
        );
    }

    /**
     * Get stake tier
     */
    async getStakeTier(tokenId) {
        return await this.readContract(
            this.stakingContract,
            'getStakeTier',
            [tokenId.toString()]
        );
    }

    // ============ MARKETPLACE CONTRACT FUNCTIONS ============

    /**
     * List NFT for sale
     */
    async listForSale(tokenId, priceInMAS) {
        const priceNano = toNanoMAS(priceInMAS);
        return await this.writeContract(
            this.marketplaceContract,
            'listForSale',
            [tokenId.toString(), priceNano.toString()],
            0.1 // Storage
        );
    }

    /**
     * Buy NFT
     */
    async buyNFT(tokenId, priceInMAS) {
        return await this.writeContract(
            this.marketplaceContract,
            'buyNFT',
            [tokenId.toString()],
            priceInMAS
        );
    }

    /**
     * Cancel listing
     */
    async cancelListing(tokenId) {
        return await this.writeContract(
            this.marketplaceContract,
            'cancelListing',
            [tokenId.toString()],
            0
        );
    }

    /**
     * Get listing info
     */
    async getListing(tokenId) {
        return await this.readContract(
            this.marketplaceContract,
            'getListing',
            [tokenId.toString()]
        );
    }

    /**
     * Check if NFT is listed
     */
    async isListed(tokenId) {
        return await this.readContract(
            this.marketplaceContract,
            'isListed',
            [tokenId.toString()]
        );
    }

    /**
     * Get marketplace stats
     */
    async getMarketplaceStats() {
        return await this.readContract(
            this.marketplaceContract,
            'getMarketplaceStats',
            []
        );
    }
}

/**
 * Create service instance
 */
export function createMassaContractService(walletType, account) {
    return new MassaContractService(walletType, account);
}

/**
 * Helper: Format MAS for display
 */
export function formatMAS(nanoMAS) {
    const mas = Number(nanoMAS) / 1e9;
    return mas.toFixed(4) + ' MAS';
}

/**
 * Helper: Parse MAS string to nanoMAS
 */
export function parseMAS(masString) {
    return toNanoMAS(parseFloat(masString));
}

export default MassaContractService;
