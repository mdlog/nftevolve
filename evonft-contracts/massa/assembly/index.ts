/**
 * EvoNFT - Massa Smart Contract Entry Point
 * 
 * This is the main entry point for all EvoNFT contracts on Massa.
 * Written in AssemblyScript using @massalabs/as-sdk
 */

// Re-export all contract functions
export * from './EvolvableNFT';
export * from './StakingPool';
export * from './Marketplace';

// Constructor - called once when contract is deployed
export function constructor(_args: StaticArray<u8>): void {
    // Initialize contract
    // This is called automatically on deployment
}
