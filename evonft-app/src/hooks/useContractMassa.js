/**
 * Contract Hooks for Massa Network
 * 
 * These hooks provide the same interface as useContract.js
 * but configured for Massa Network
 */

import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import {
    CONTRACT_ADDRESS,
    STAKING_CONTRACT,
    BREEDING_CONTRACT,
    MARKETPLACE_CONTRACT,
    CONTRACT_ABI,
    STAKING_ABI,
    BREEDING_ABI,
    MARKETPLACE_ABI,
    CURRENT_NETWORK
} from '../config/contractsMassa';

/**
 * Hook untuk interact dengan NFT contract
 */
export function useContract() {
    const { provider, signer, account } = useMassaWeb3();
    const [contract, setContract] = useState(null);
    const [contractWithSigner, setContractWithSigner] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        console.log('🔄 useContract (Massa) effect triggered');
        console.log('📍 CONTRACT_ADDRESS:', CONTRACT_ADDRESS);

        if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS.startsWith('AS_')) {
            console.error('❌ Contract address not configured for Massa');
            setError('Contract address not configured. Deploy contracts first.');
            setLoading(false);
            return;
        }

        async function initContract() {
            try {
                if (provider) {
                    console.log('🔧 Creating read-only contract for Massa...');
                    const readContract = new ethers.Contract(
                        CONTRACT_ADDRESS,
                        CONTRACT_ABI,
                        provider
                    );

                    // Verify contract exists
                    try {
                        const code = await provider.getCode(CONTRACT_ADDRESS);
                        if (code === '0x') {
                            console.error('❌ No contract found at address:', CONTRACT_ADDRESS);
                            setError(`Contract not found on ${CURRENT_NETWORK.name}`);
                            setLoading(false);
                            return;
                        }
                        console.log('✅ Contract verified on Massa');
                    } catch (verifyErr) {
                        console.warn('⚠️ Contract verification skipped:', verifyErr.message);
                    }

                    setContract(readContract);
                }

                if (signer) {
                    console.log('🔧 Creating contract with signer for Massa...');
                    const writeContract = new ethers.Contract(
                        CONTRACT_ADDRESS,
                        CONTRACT_ABI,
                        signer
                    );
                    setContractWithSigner(writeContract);
                }

                setLoading(false);
            } catch (err) {
                console.error('❌ Error initializing contract:', err);
                setError(err.message);
                setLoading(false);
            }
        }

        initContract();
    }, [provider, signer]);

    return {
        contract,
        contractWithSigner,
        loading,
        error,
        isReady: !!contract && !!contractWithSigner
    };
}

/**
 * Hook untuk Staking contract
 */
export function useStakingContract() {
    const { provider, signer } = useMassaWeb3();
    const [contract, setContract] = useState(null);
    const [contractWithSigner, setContractWithSigner] = useState(null);

    useEffect(() => {
        if (!STAKING_CONTRACT || STAKING_CONTRACT.startsWith('AS_')) return;

        if (provider) {
            setContract(new ethers.Contract(STAKING_CONTRACT, STAKING_ABI, provider));
        }
        if (signer) {
            setContractWithSigner(new ethers.Contract(STAKING_CONTRACT, STAKING_ABI, signer));
        }
    }, [provider, signer]);

    return { contract, contractWithSigner };
}

/**
 * Hook untuk Breeding contract
 */
export function useBreedingContract() {
    const { provider, signer } = useMassaWeb3();
    const [contract, setContract] = useState(null);
    const [contractWithSigner, setContractWithSigner] = useState(null);

    useEffect(() => {
        if (!BREEDING_CONTRACT || BREEDING_CONTRACT.startsWith('AS_')) return;

        if (provider) {
            setContract(new ethers.Contract(BREEDING_CONTRACT, BREEDING_ABI, provider));
        }
        if (signer) {
            setContractWithSigner(new ethers.Contract(BREEDING_CONTRACT, BREEDING_ABI, signer));
        }
    }, [provider, signer]);

    return { contract, contractWithSigner };
}

/**
 * Hook untuk Marketplace contract
 */
export function useMarketplaceContract() {
    const { provider, signer } = useMassaWeb3();
    const [contract, setContract] = useState(null);
    const [contractWithSigner, setContractWithSigner] = useState(null);

    useEffect(() => {
        if (!MARKETPLACE_CONTRACT || MARKETPLACE_CONTRACT.startsWith('AS_')) return;

        if (provider) {
            setContract(new ethers.Contract(MARKETPLACE_CONTRACT, MARKETPLACE_ABI, provider));
        }
        if (signer) {
            setContractWithSigner(new ethers.Contract(MARKETPLACE_CONTRACT, MARKETPLACE_ABI, signer));
        }
    }, [provider, signer]);

    return { contract, contractWithSigner };
}

/**
 * Hook untuk NFT data
 */
export function useNFT(tokenId) {
    const { contract } = useContract();
    const [nft, setNft] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!contract || tokenId === undefined) return;

        async function loadNFT() {
            try {
                setLoading(true);
                setError(null);

                const uri = await contract.tokenURI(tokenId);
                const [version, lastEvolved, nextEvolveTime] = await contract.getEvolutionInfo(tokenId);
                const owner = await contract.ownerOf(tokenId);
                const canEvolve = await contract.canEvolve(tokenId);

                let xp = 0;
                try {
                    xp = Number(await contract.tokenXP(tokenId));
                } catch (e) {
                    console.warn('Could not get XP:', e.message);
                }

                // Default metadata
                let metadata = {
                    name: `EvoNFT #${tokenId}`,
                    description: 'An evolving NFT on Massa',
                    level: 1,
                    rarity: 'Common',
                    attributes: []
                };

                // Try to fetch from IPFS
                try {
                    const metadataUrl = uri.replace('ipfs://', 'https://ipfs.io/ipfs/');
                    const response = await fetch(metadataUrl, { timeout: 10000 });
                    if (response.ok) {
                        metadata = { ...metadata, ...(await response.json()) };
                    }
                } catch (e) {
                    console.warn('IPFS fetch failed:', e.message);
                }

                setNft({
                    id: tokenId,
                    uri,
                    owner,
                    version: Number(version),
                    lastEvolved: Number(lastEvolved),
                    nextEvolveTime: Number(nextEvolveTime),
                    canEvolve,
                    xp,
                    ...metadata
                });

                setLoading(false);
            } catch (err) {
                console.error('Error loading NFT:', err);
                setError(err.message);
                setLoading(false);
            }
        }

        loadNFT();
    }, [contract, tokenId]);

    return { nft, loading, error };
}

/**
 * Hook untuk user's NFT collection
 */
export function useMyNFTs() {
    const { contract } = useContract();
    const { account } = useMassaWeb3();
    const [nfts, setNfts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const refetch = useCallback(async () => {
        if (!contract || !account) return;

        try {
            setLoading(true);
            setError(null);

            const totalMinted = await contract.totalMinted();
            const ownedTokens = [];

            // Scan for owned tokens
            for (let i = 0; i < Math.min(Number(totalMinted), 100); i++) {
                try {
                    const owner = await contract.ownerOf(i);
                    if (owner.toLowerCase() === account.toLowerCase()) {
                        ownedTokens.push(i);
                    }
                } catch (e) {
                    continue;
                }
            }

            // Load metadata for each
            const nftPromises = ownedTokens.map(async (tokenId) => {
                try {
                    const uri = await contract.tokenURI(tokenId);
                    const [version, lastEvolved, nextEvolveTime] = await contract.getEvolutionInfo(tokenId);
                    const canEvolve = await contract.canEvolve(tokenId);

                    let metadata = {
                        name: `EvoNFT #${tokenId}`,
                        level: 1,
                        rarity: 'Common'
                    };

                    try {
                        const metadataUrl = uri.replace('ipfs://', 'https://ipfs.io/ipfs/');
                        const response = await fetch(metadataUrl, { timeout: 10000 });
                        if (response.ok) {
                            metadata = { ...metadata, ...(await response.json()) };
                        }
                    } catch (e) {
                        // Use default
                    }

                    return {
                        id: tokenId,
                        uri,
                        version: Number(version),
                        lastEvolved: Number(lastEvolved),
                        nextEvolveTime: Number(nextEvolveTime),
                        canEvolve,
                        ...metadata
                    };
                } catch (err) {
                    return {
                        id: tokenId,
                        name: `EvoNFT #${tokenId}`,
                        level: 1,
                        rarity: 'Common'
                    };
                }
            });

            const loadedNFTs = await Promise.all(nftPromises);
            setNfts(loadedNFTs.filter(Boolean));
            setLoading(false);
        } catch (err) {
            console.error('Error loading NFTs:', err);
            setError(err.message);
            setLoading(false);
        }
    }, [contract, account]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { nfts, loading, error, refetch };
}

/**
 * Hook untuk contract stats
 */
export function useContractStats() {
    const { contract } = useContract();
    const [stats, setStats] = useState({
        totalMinted: 0,
        maxSupply: 0,
        mintPrice: '0',
        cooldown: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!contract) return;

        async function loadStats() {
            try {
                const [totalMinted, maxSupply, mintPrice, cooldown] = await Promise.all([
                    contract.totalMinted(),
                    contract.maxSupply(),
                    contract.mintPrice(),
                    contract.cooldown()
                ]);

                setStats({
                    totalMinted: Number(totalMinted),
                    maxSupply: Number(maxSupply),
                    // Massa uses 9 decimals
                    mintPrice: (Number(mintPrice) / 1e9).toString(),
                    cooldown: Number(cooldown)
                });

                setLoading(false);
            } catch (err) {
                console.error('Error loading stats:', err);
                setLoading(false);
            }
        }

        loadStats();
    }, [contract]);

    return { stats, loading };
}

/**
 * Hook untuk mint NFT
 */
export function useMint() {
    const { contractWithSigner } = useContract();
    const { account } = useMassaWeb3();
    const [minting, setMinting] = useState(false);
    const [error, setError] = useState(null);

    const mint = useCallback(async (metadataUri) => {
        if (!contractWithSigner || !account) {
            throw new Error('Wallet not connected');
        }

        setMinting(true);
        setError(null);

        try {
            const mintPrice = await contractWithSigner.mintPrice();

            const tx = await contractWithSigner.mint(account, metadataUri, {
                value: mintPrice
            });

            console.log('Mint transaction sent:', tx.hash);
            const receipt = await tx.wait();
            console.log('Mint confirmed in block:', receipt.blockNumber);

            // Extract token ID from event
            const event = receipt.logs.find(log => {
                try {
                    const parsed = contractWithSigner.interface.parseLog(log);
                    return parsed.name === 'Minted';
                } catch {
                    return false;
                }
            });

            let tokenId = null;
            if (event) {
                const parsed = contractWithSigner.interface.parseLog(event);
                tokenId = Number(parsed.args.tokenId);
            }

            setMinting(false);
            return {
                success: true,
                tokenId,
                txHash: receipt.hash,
                blockNumber: receipt.blockNumber
            };
        } catch (err) {
            console.error('Mint error:', err);
            setError(err.message);
            setMinting(false);
            throw err;
        }
    }, [contractWithSigner, account]);

    return { mint, minting, error };
}

// Export all hooks
export default {
    useContract,
    useStakingContract,
    useBreedingContract,
    useMarketplaceContract,
    useNFT,
    useMyNFTs,
    useContractStats,
    useMint
};
