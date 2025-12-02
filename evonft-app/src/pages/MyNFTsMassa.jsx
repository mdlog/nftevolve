/**
 * My NFTs Page for Massa Network
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { MASSA_CONTRACTS } from '../config/massa';

export default function MyNFTsMassa() {
    const { account, isConnected, web3 } = useMassaWeb3();

    const [nfts, setNfts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isConnected && account) {
            loadMyNFTs();
        } else {
            setLoading(false);
        }
    }, [isConnected, account]);

    const loadMyNFTs = async () => {
        try {
            setLoading(true);
            setError(null);

            // Get total minted
            const totalResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                targetFunction: 'totalMinted',
                parameter: []
            });

            console.log('Total minted result:', totalResult);

            // Parse result - format: result[0].result[0].result.Ok = [u64 bytes]
            let totalMinted = 0;
            try {
                const okBytes = totalResult?.[0]?.result?.[0]?.result?.Ok;
                console.log('Ok bytes:', okBytes);
                if (okBytes && okBytes.length >= 8) {
                    totalMinted = Number(new DataView(new Uint8Array(okBytes).buffer).getBigUint64(0, true));
                }
            } catch (e) {
                console.warn('Parse totalMinted error:', e);
            }

            if (totalMinted === 0) totalMinted = 10;
            console.log('Total minted:', totalMinted);

            // Scan for owned tokens
            const ownedNFTs = [];

            for (let tokenId = 0; tokenId < Math.min(totalMinted, 50); tokenId++) {
                try {
                    // Serialize tokenId as u64 (8 bytes, little-endian)
                    const tokenIdBytes = new Uint8Array(8);
                    new DataView(tokenIdBytes.buffer).setBigUint64(0, BigInt(tokenId), true);

                    const ownerResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        targetFunction: 'ownerOf',
                        parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                    });

                    console.log(`Token ${tokenId} owner result:`, ownerResult);

                    // Parse owner - format: result[0].result[0].result.Ok = [string bytes]
                    const okBytes = ownerResult?.[0]?.result?.[0]?.result?.Ok;
                    console.log(`Token ${tokenId} Ok bytes:`, okBytes);

                    if (okBytes && okBytes.length > 0) {
                        // Decode full string (no length prefix needed)
                        const ownerAddress = new TextDecoder().decode(new Uint8Array(okBytes));
                        console.log(`Token ${tokenId} owner address:`, ownerAddress, 'my account:', account);

                        // Compare addresses (case-insensitive)
                        const isOwner = ownerAddress && account &&
                            ownerAddress.trim().toLowerCase() === account.trim().toLowerCase();

                        if (isOwner) {
                            // Get token URI
                            const uriResult = await web3.contract.readSmartContract({
                                maxGas: 100000000,
                                targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                                targetFunction: 'tokenURI',
                                parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                            });

                            let metadata = { name: `EvoNFT #${tokenId}`, level: 1, rarity: 'common' };

                            // Try to fetch metadata from IPFS
                            const uriBytes = uriResult?.[0]?.result?.[0]?.result?.Ok;
                            if (uriBytes && uriBytes.length > 0) {
                                const uri = new TextDecoder().decode(new Uint8Array(uriBytes));
                                console.log(`Token ${tokenId} URI:`, uri);

                                if (uri.startsWith('ipfs://')) {
                                    try {
                                        const ipfsUrl = uri.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/');
                                        const response = await fetch(ipfsUrl);
                                        if (response.ok) {
                                            metadata = await response.json();
                                        }
                                    } catch (e) {
                                        console.warn('Failed to fetch metadata:', e);
                                    }
                                }
                            }

                            ownedNFTs.push({
                                id: tokenId,
                                ...metadata
                            });
                        }
                    }
                } catch (e) {
                    console.warn(`Error checking token ${tokenId}:`, e);
                }
            }

            console.log('Owned NFTs:', ownedNFTs);
            setNfts(ownedNFTs);
            setLoading(false);

        } catch (err) {
            console.error('Load NFTs error:', err);
            setError(err.message);
            setLoading(false);
        }
    };

    if (!isConnected) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="text-6xl mb-4">🔗</div>
                    <h2 className="text-2xl font-bold mb-2">Connect Wallet</h2>
                    <p className="text-slate-400">Connect your wallet to view your NFTs</p>
                </div>
            </div>
        );
    }

    return (
        <div className="py-12 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold">My Collection</h1>
                        <p className="text-slate-400">Your EvoNFTs on Massa</p>
                    </div>
                    <Link
                        to="/mint"
                        className="px-6 py-3 bg-primary-500 hover:bg-primary-600 rounded-xl font-semibold"
                    >
                        + Mint New
                    </Link>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="text-center py-20">
                        <div className="text-4xl animate-spin mb-4">⟳</div>
                        <p className="text-slate-400">Loading your NFTs...</p>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-lg mb-6">
                        <p className="text-red-400">{error}</p>
                    </div>
                )}

                {/* Empty State */}
                {!loading && nfts.length === 0 && (
                    <div className="text-center py-20 glass rounded-2xl">
                        <div className="text-6xl mb-4">🎨</div>
                        <h3 className="text-xl font-bold mb-2">No NFTs Yet</h3>
                        <p className="text-slate-400 mb-6">Mint your first EvoNFT to get started!</p>
                        <Link
                            to="/mint"
                            className="inline-block px-8 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-xl font-semibold"
                        >
                            Mint Now
                        </Link>
                    </div>
                )}

                {/* NFT Grid */}
                {!loading && nfts.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {nfts.map((nft) => (
                            <NFTCard key={nft.id} nft={nft} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function NFTCard({ nft }) {
    // Get creature emoji based on type
    const getCreatureEmoji = (type) => {
        const types = {
            cat: '🐱', rabbit: '🐰', wolf: '🐺', fox: '🦊',
            dragon: '🐉', phoenix: '🔥', unicorn: '🦄', griffin: '🦅'
        };
        return types[type?.toLowerCase()] || '🐉';
    };

    // Get rarity color
    const getRarityColor = (rarity) => {
        const colors = {
            common: 'text-slate-400',
            uncommon: 'text-green-400',
            rare: 'text-blue-400',
            epic: 'text-purple-400',
            legendary: 'text-yellow-400'
        };
        return colors[rarity?.toLowerCase()] || 'text-slate-400';
    };

    return (
        <Link
            to={`/nft/${nft.id}`}
            className="glass rounded-xl overflow-hidden hover:scale-105 transition-transform"
        >
            <div className="aspect-square bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center">
                <span className="text-7xl">{getCreatureEmoji(nft.creatureType)}</span>
            </div>
            <div className="p-4">
                <h3 className="font-bold">{nft.name || `EvoNFT #${nft.id}`}</h3>
                <div className="flex justify-between items-center text-sm">
                    <span className={`capitalize ${getRarityColor(nft.rarity)}`}>
                        {nft.rarity || 'Common'}
                    </span>
                    <span className="text-slate-500">
                        Lvl {nft.attributes?.find(a => a.trait_type === 'Level')?.value || nft.level || 1}
                    </span>
                </div>
            </div>
        </Link>
    );
}
