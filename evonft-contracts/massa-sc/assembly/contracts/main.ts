/**
 * EvoNFT - Main Entry Point
 * 
 * This file exports all EvoNFT contract functions.
 */

// Re-export all functions from EvolvableNFT
export {
  constructor,
  name,
  symbol,
  totalMinted,
  maxSupply,
  mintPrice,
  ownerOf,
  tokenURI,
  balanceOf,
  tokenXP,
  getEvolutionInfo,
  canEvolve,
  mint,
  feed,
  train,
  getStats,
  evolve,
  transfer,
  marketplaceTransfer,
  setMarketplace,
  setMintPrice,
  withdraw,
  // ASC functions
  enableASC,
  disableASC,
  isASCEnabled,
  autoEvolutionCheck,
  getASCStatus,
} from './EvolvableNFT';
