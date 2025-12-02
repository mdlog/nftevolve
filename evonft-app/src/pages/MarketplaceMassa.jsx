/**
 * Explorer Page for Massa Network
 * Shows all minted NFTs
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { MASSA_CONTRACTS } from '../config/massa';

export default function MarketplaceMassa() {
    const { account, isConnected, web3 } = useMassaWeb3();

    const [allNFTs, setAllNFTs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [totalMinted, setTotalMinted] = useState(0);

    useEffect(() => {
        if (web3) {
            loadAllNFTs();
        }
    }, [web3]);

    const loadAllNFTs = async () => {
        try {
            setLoading(true);

            // Get total minted
            const totalResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                targetFunction: 'totalMinted',
                parameter: []
            });

            let total = 0;
            try {
                const okBytes = totalResult?.[0]?.result?.[0]?.result?.Ok;
                if (okBytes && okBytes.length >= 8) {
                    total = Number(new DataView(new Uint8Array(okBytes).buffer).getBigUint64(0, true));
                }
            } catch (e) {
                console.warn('Parse error:', e);
            }

            setTotalMinted(total);
            console.log('Total minted:', total);

            // Load all NFTs
            const nfts = [];
            for (let tokenId = 0; tokenId < total; tokenId++) {
                try {
                    // Get owner
                    const ownerResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        targetFunction: 'ownerOf',
                        parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                    });

                    let owner = '';
                    const okBytes = ownerResult?.[0]?.result?.[0]?.result?.Ok;
                    if (okBytes && okBytes.length > 0) {
                        owner = new TextDecoder().decode(new Uint8Array(okBytes));
                    }

                    // Get token URI
                    const uriResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        targetFunction: 'tokenURI',
                        parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                    });

                    let metadata = { name: `EvoNFT #${tokenId}`, level: 1, rarity: 'common' };
                    const uriBytes = uriResult?.[0]?.result?.[0]?.result?.Ok;
                    if (uriBytes && uriBytes.length > 0) {
                        const uri = new TextDecoder().decode(new Uint8Array(uriBytes));
                        if (uri.startsWith('ipfs://')) {
                            try {
                                const ipfsUrl = uri.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/');
                                const response = await fetch(ipfsUrl);
                                if (response.ok) {
                                    metadata = await response.json();
                                }
                            } catch (e) {
                                console.warn('Fetch metadata error:', e);
                            }
                        }
                    }

                    // Check if listed for sale
                    let isListed = false;
                    let listingPrice = 0;
                    try {
                        // Get listing data directly
                        const listingResult = await web3.contract.readSmartContract({
                            maxGas: 100000000,
                            targetAddress: MASSA_CONTRACTS.MARKETPLACE_CONTRACT,
                            targetFunction: 'getListing',
                            parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                        });

                        console.log(`Token ${tokenId} raw listing result:`, JSON.stringify(listingResult));

                        // Try multiple ways to extract the data
                        let listingBytes = null;

                        // Method 1: Standard path
                        listingBytes = listingResult?.[0]?.result?.[0]?.result?.Ok;

                        // Method 2: Direct result
                        if (!listingBytes) {
                            listingBytes = listingResult?.result?.Ok || listingResult?.Ok;
                        }

                        // Method 3: returnValue
                        if (!listingBytes && listingResult?.[0]?.result?.[0]?.returnValue) {
                            listingBytes = listingResult[0].result[0].returnValue;
                        }

                        if (listingBytes && listingBytes.length > 0) {
                            const listingStr = new TextDecoder().decode(new Uint8Array(listingBytes));
                            console.log(`Token ${tokenId} listing string:`, listingStr);

                            // Parse listing data
                            // Format can be:
                            // - "seller,price,listedAt" (3 parts - old format, if exists = listed)
                            // - "seller,price,listedAt,active" (4 parts - new format, check active=1)
                            if (listingStr && listingStr.length > 0) {
                                const parts = listingStr.split(',');
                                console.log(`Token ${tokenId} listing parts:`, parts);

                                if (parts.length >= 3) {
                                    // If 4 parts, check active flag
                                    if (parts.length >= 4) {
                                        isListed = parts[3].trim() === '1';
                                    } else {
                                        // Old format: if data exists, it's listed
                                        isListed = true;
                                    }

                                    if (isListed) {
                                        listingPrice = parseInt(parts[1]) || 0;
                                    }
                                }
                            }
                        }

                        console.log(`Token ${tokenId} final: isListed=${isListed}, price=${listingPrice}`);
                    } catch (e) {
                        // Token not listed - this is normal
                        console.log(`Token ${tokenId} not listed or error:`, e.message);
                    }

                    nfts.push({
                        id: tokenId,
                        owner,
                        isOwner: owner === account,
                        isListed,
                        listingPrice,
                        ...metadata
                    });
                } catch (e) {
                    console.warn(`Error loading token ${tokenId}:`, e);
                }
            }

            setAllNFTs(nfts);
            setLoading(false);

        } catch (err) {
            console.error('Load NFTs error:', err);
            setLoading(false);
        }
    };

    const truncateAddress = (addr) => {
        if (!addr) return '';
        return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
    };

    return (
        <div className="py-12 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold mb-2">
                        <span className="text-gradient">Explore NFTs</span>
                    </h1>
                    <p className="text-slate-400">Discover all EvoNFTs on Massa Network</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                    <StatCard icon="🎨" title="Total Minted" value={totalMinted} />
                    <StatCard icon="👥" title="Unique Owners" value={new Set(allNFTs.map(n => n.owner)).size} />
                    <StatCard icon="🏷️" title="For Sale" value={allNFTs.filter(n => n.isListed).length} />
                    <StatCard icon="📊" title="Collection" value="EvoNFT" />
                </div>

                {/* NFT Grid */}
                <div className="glass rounded-2xl p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold">All NFTs</h2>
                        <button
                            onClick={loadAllNFTs}
                            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm"
                        >
                            🔄 Refresh
                        </button>
                    </div>

                    {loading ? (
                        <div className="text-center py-12">
                            <div className="animate-spin text-3xl mb-4">⟳</div>
                            <p className="text-slate-400">Loading NFTs...</p>
                        </div>
                    ) : allNFTs.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="text-6xl mb-4">🎨</div>
                            <h3 className="text-xl font-bold mb-2">No NFTs Minted Yet</h3>
                            <p className="text-slate-400 mb-6">Be the first to mint an EvoNFT!</p>
                            <Link
                                to="/mint"
                                className="inline-block px-8 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-xl font-semibold"
                            >
                                Mint Now
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {allNFTs.map((nft) => (
                                <NFTCard key={nft.id} nft={nft} truncateAddress={truncateAddress} />
                            ))}
                        </div>
                    )}
                </div>

                {/* Contract Info */}
                <div className="mt-8 text-center text-sm text-slate-500">
                    <p>NFT Contract: {MASSA_CONTRACTS.NFT_CONTRACT}</p>
                </div>
            </div>
        </div>
    );
}

function StatCard({ icon, title, value }) {
    return (
        <div className="glass rounded-xl p-6 text-center">
            <div className="text-3xl mb-2">{icon}</div>
            <div className="text-2xl font-bold text-primary-400">{value}</div>
            <div className="text-slate-400">{title}</div>
        </div>
    );
}

function NFTCard({ nft, truncateAddress }) {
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
        <Link to={`/nft/${nft.id}`} className="glass rounded-xl overflow-hidden hover:scale-105 transition-transform block">
            <div className="aspect-square bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center relative">
                <span className="text-7xl">{getCreatureEmoji(nft.creatureType)}</span>

                {/* Badges */}
                <div className="absolute top-2 right-2 flex flex-col gap-1">
                    {nft.isListed && (
                        <span className="px-2 py-1 bg-green-500 rounded text-xs font-bold">
                            FOR SALE
                        </span>
                    )}
                    {nft.isOwner && (
                        <span className="px-2 py-1 bg-primary-500 rounded text-xs font-bold">
                            YOURS
                        </span>
                    )}
                </div>
            </div>
            <div className="p-4">
                <h3 className="font-bold mb-1">{nft.name || `EvoNFT #${nft.id}`}</h3>

                {/* Price if listed */}
                {nft.isListed && nft.listingPrice > 0 && (
                    <div className="mb-2 text-green-400 font-bold text-sm">
                        💰 {(nft.listingPrice / 1e9).toFixed(2)} MAS
                    </div>
                )}

                <div className="flex justify-between items-center text-sm">
                    <span className={`capitalize ${getRarityColor(nft.rarity)}`}>
                        {nft.rarity || 'Common'}
                    </span>
                    <span className="text-slate-500">
                        {truncateAddress(nft.owner)}
                    </span>
                </div>
                {nft.attributes && (
                    <div className="mt-2 text-xs text-slate-400">
                        Level {nft.attributes.find(a => a.trait_type === 'Level')?.value || 1}
                    </div>
                )}
            </div>
        </Link>
    );
}
