/**
 * Massa Network Module Index
 * 
 * Import this file to get all Massa-related exports
 * 
 * Usage:
 *   import { MassaWeb3Provider, useMassaWeb3, useContract } from './massa-index';
 */

// Context
export { MassaWeb3Provider, useMassaWeb3, useWeb3 } from './context/MassaWeb3Context';

// Config
export {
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
    isAutonomousSCSupported
} from './config/massa';

export {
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
    getExplorerUrl
} from './config/contractsMassa';

// Hooks
export {
    useContract,
    useStakingContract,
    useBreedingContract,
    useMarketplaceContract,
    useNFT,
    useMyNFTs,
    useContractStats,
    useMint
} from './hooks/useContractMassa';

// Components
export { default as NavbarMassa } from './components/NavbarMassa';
export { default as MintNFTMassa } from './components/MintNFTMassa';
