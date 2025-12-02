/**
 * Smart Contract Configuration for Massa Network
 * This file replaces contracts.js when deploying to Massa
 */

import { CURRENT_MASSA_NETWORK, MASSA_CONTRACTS, MASSA_PRICES } from './massa';

// Network Configuration
export const NETWORKS = {
    MASSA_BUILDNET: {
        chainId: 77658366,
        name: 'Massa Buildnet',
        rpcUrl: 'https://buildnet.massa.net/api/v2',
        blockExplorer: 'https://buildnet.massexplo.io',
        nativeCurrency: {
            name: 'Massa',
            symbol: 'MAS',
            decimals: 9
        }
    },
    MASSA_MAINNET: {
        chainId: 77658377,
        name: 'Massa Mainnet',
        rpcUrl: 'https://mainnet.massa.net/api/v2',
        blockExplorer: 'https://massexplo.io',
        nativeCurrency: {
            name: 'Massa',
            symbol: 'MAS',
            decimals: 9
        }
    }
};

// Current Network
export const CURRENT_NETWORK = CURRENT_MASSA_NETWORK;

// Contract Addresses - Use Massa env vars or fallback to config
export const CONTRACT_ADDRESS = import.meta.env.VITE_MASSA_NFT_CONTRACT || MASSA_CONTRACTS.NFT_CONTRACT;
export const STAKING_CONTRACT = import.meta.env.VITE_MASSA_STAKING_CONTRACT || MASSA_CONTRACTS.STAKING_CONTRACT;
export const BREEDING_CONTRACT = import.meta.env.VITE_MASSA_BREEDING_CONTRACT || MASSA_CONTRACTS.BREEDING_CONTRACT;
export const MARKETPLACE_CONTRACT = import.meta.env.VITE_MASSA_MARKETPLACE_CONTRACT || MASSA_CONTRACTS.MARKETPLACE_CONTRACT;

// Debug logging
console.log('🔍 Massa Contract Addresses:');
console.log('   NFT:', CONTRACT_ADDRESS);
console.log('   Staking:', STAKING_CONTRACT);
console.log('   Breeding:', BREEDING_CONTRACT);
console.log('   Marketplace:', MARKETPLACE_CONTRACT);

// Contract ABI (same as Polygon - EVM compatible)
export const CONTRACT_ABI = [
    // Read functions
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function totalMinted() view returns (uint256)",
    "function maxSupply() view returns (uint256)",
    "function mintPrice() view returns (uint256)",
    "function cooldown() view returns (uint256)",
    "function tokenURI(uint256 tokenId) view returns (string)",
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function balanceOf(address owner) view returns (uint256)",
    "function getEvolutionInfo(uint256 tokenId) view returns (uint256, uint256, uint256, uint256)",
    "function canEvolve(uint256 tokenId) view returns (bool)",
    "function version(uint256 tokenId) view returns (uint256)",
    "function tokenXP(uint256 tokenId) view returns (uint256)",
    "function getTokenStats(uint256 tokenId) view returns (uint8[5])",
    "function getTokenProgress(uint256 tokenId) view returns (uint256, uint256, uint256, uint256)",

    // ERC-721 Approval functions
    "function approve(address to, uint256 tokenId)",
    "function getApproved(uint256 tokenId) view returns (address)",
    "function setApprovalForAll(address operator, bool approved)",
    "function isApprovedForAll(address owner, address operator) view returns (bool)",

    // Write functions
    "function mint(address to, string memory uri) payable returns (uint256)",
    "function feed(uint256 tokenId, uint8 foodType) payable",
    "function train(uint256 tokenId, uint8 statType) payable",

    // Events
    "event Minted(address indexed to, uint256 indexed tokenId, string uri)",
    "event Evolved(uint256 indexed tokenId, string oldURI, string newURI, uint256 version, uint256 timestamp)",
    "event Fed(uint256 indexed tokenId, uint8 foodType, uint256 xpGained, uint256 totalXP)",
    "event Trained(uint256 indexed tokenId, uint8 statType, uint8 newValue, uint256 xpGained)"
];

// Staking Contract ABI
export const STAKING_ABI = [
    "function stake(uint256 tokenId)",
    "function unstake(uint256 tokenId)",
    "function claimRewards(uint256 tokenId)",
    "function batchStake(uint256[] calldata tokenIds)",
    "function batchClaimRewards(uint256[] calldata tokenIds)",
    "function getPendingRewards(uint256 tokenId) view returns (uint256 xpReward, uint256 maticReward)",
    "function getStakeTier(uint256 tokenId) view returns (string memory tier, uint256 bonus)",
    "function getUserStakes(address user) view returns (uint256[])",
    "function getStakeInfo(uint256 tokenId) view returns (address owner, uint256 stakedAt, uint256 lastClaimAt, uint256 daysStaked, uint256 pendingXP, uint256 pendingMatic)",
    "function stakes(uint256 tokenId) view returns (address owner, uint256 stakedAt, uint256 lastClaimAt)",
    "function totalStaked() view returns (uint256)",
    "event Staked(address indexed user, uint256 indexed tokenId, uint256 timestamp)",
    "event Unstaked(address indexed user, uint256 indexed tokenId, uint256 timestamp)",
    "event RewardsClaimed(address indexed user, uint256 indexed tokenId, uint256 xp, uint256 matic)"
];

// Breeding Contract ABI
export const BREEDING_ABI = [
    "function breed(uint256 parent1Id, uint256 parent2Id) payable returns (uint256 offspringId)",
    "function canBreed(uint256 tokenId) view returns (bool)",
    "function getTimeUntilBreedable(uint256 tokenId) view returns (uint256)",
    "function getBreedingInfo(uint256 tokenId) view returns (uint256 breedCount, uint256 lastBreedTime, uint256 generation, bool canBreedNow, uint256 timeUntilBreedable)",
    "function predictOffspringStats(uint256 parent1Id, uint256 parent2Id) view returns (uint256 strength, uint256 speed, uint256 intelligence, uint256 defense, uint256 luck, uint256 generation)",
    "function breedingFee() view returns (uint256)",
    "function breedingCooldown() view returns (uint256)",
    "function maxBreedCount() view returns (uint256)",
    "event Bred(uint256 indexed parent1Id, uint256 indexed parent2Id, uint256 indexed offspringId, address breeder, uint256 timestamp)"
];

// Marketplace Contract ABI
export const MARKETPLACE_ABI = [
    "function listForSale(uint256 tokenId, uint256 price)",
    "function buyNFT(uint256 tokenId) payable",
    "function cancelListing(uint256 tokenId)",
    "function updatePrice(uint256 tokenId, uint256 newPrice)",
    "function getListing(uint256 tokenId) view returns (address seller, uint256 price, uint256 listedAt, bool active)",
    "function isListed(uint256 tokenId) view returns (bool)",
    "function getMarketplaceStats() view returns (uint256 totalListings, uint256 totalSales, uint256 totalVolume, uint256 marketplaceFee)",
    "function listings(uint256 tokenId) view returns (address seller, uint256 price, uint256 listedAt, bool active)",
    "function marketplaceFee() view returns (uint256)",
    "event Listed(uint256 indexed tokenId, address indexed seller, uint256 price, uint256 timestamp)",
    "event Sold(uint256 indexed tokenId, address indexed buyer, address indexed seller, uint256 price, uint256 timestamp)",
    "event Cancelled(uint256 indexed tokenId, address indexed seller, uint256 timestamp)"
];

// Prices in MAS (Massa native token)
export const PRICES = {
    MINT: MASSA_PRICES.MINT_PRICE,
    FEED: MASSA_PRICES.FEED_PRICE,
    TRAIN: MASSA_PRICES.TRAIN_PRICE,
    BREEDING: MASSA_PRICES.BREEDING_FEE,
};

// Helper function to add network to wallet
export async function addNetworkToWallet(network = CURRENT_NETWORK) {
    if (!window.ethereum) {
        throw new Error('No wallet detected');
    }

    try {
        await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
                chainId: `0x${network.chainId.toString(16)}`,
                chainName: network.name,
                nativeCurrency: network.nativeCurrency,
                rpcUrls: [network.rpcUrl],
                blockExplorerUrls: [network.blockExplorer]
            }]
        });
    } catch (error) {
        console.error('Error adding network:', error);
        throw error;
    }
}

// Helper function to switch network
export async function switchNetwork(network = CURRENT_NETWORK) {
    if (!window.ethereum) {
        throw new Error('No wallet detected');
    }

    try {
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${network.chainId.toString(16)}` }]
        });
    } catch (error) {
        if (error.code === 4902) {
            await addNetworkToWallet(network);
        } else {
            throw error;
        }
    }
}

// Helper to get block explorer URL
export function getExplorerUrl(type, value, network = CURRENT_NETWORK) {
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

// Export all
export default {
    NETWORKS,
    CURRENT_NETWORK,
    CONTRACT_ADDRESS,
    STAKING_CONTRACT,
    BREEDING_CONTRACT,
    MARKETPLACE_CONTRACT,
    CONTRACT_ABI,
    STAKING_ABI,
    BREEDING_ABI,
    MARKETPLACE_ABI,
    PRICES,
    addNetworkToWallet,
    switchNetwork,
    getExplorerUrl
};
