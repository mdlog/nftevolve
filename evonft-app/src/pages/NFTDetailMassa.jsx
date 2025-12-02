/**
 * NFT Detail Page for Massa Network
 */

import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { useTransaction } from '../components/TransactionToast';
import { MASSA_CONTRACTS } from '../config/massa';

// Helper: Serialize u64 to bytes (little-endian)
function u64ToBytes(value) {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setBigUint64(0, BigInt(value), true); // little-endian
    return new Uint8Array(buffer);
}

// Helper: Combine byte arrays
function serializeArgs(...args) {
    const totalLength = args.reduce((sum, arr) => sum + arr.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const arr of args) {
        result.set(arr, offset);
        offset += arr.length;
    }
    return Array.from(result);
}

export default function NFTDetailMassa() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { account, isConnected, web3 } = useMassaWeb3();
    const { executeTransaction } = useTransaction();

    const [nft, setNft] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [showListModal, setShowListModal] = useState(false);
    const [listPrice, setListPrice] = useState('1');
    const [listingInfo, setListingInfo] = useState(null); // { isListed, price, seller }
    const [refreshing, setRefreshing] = useState(false); // For showing refresh indicator

    useEffect(() => {
        if (web3 && id !== undefined) {
            loadNFTDetail();
        }
    }, [web3, id]);

    const loadNFTDetail = async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }
            setError(null);
            const tokenId = parseInt(id);

            // Get owner - use typed parameter like MarketplaceMassa
            const ownerResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                targetFunction: 'ownerOf',
                parameter: [{ type: web3.contract.types.U64, value: tokenId }]
            });

            let owner = '';
            const ownerBytes = ownerResult?.[0]?.result?.[0]?.result?.Ok;
            if (ownerBytes && ownerBytes.length > 0) {
                owner = new TextDecoder().decode(new Uint8Array(ownerBytes));
            }

            // Get token URI
            const uriResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                targetFunction: 'tokenURI',
                parameter: [{ type: web3.contract.types.U64, value: tokenId }]
            });

            let metadata = { name: `EvoNFT #${tokenId}`, level: 1, rarity: 'common', attributes: [] };
            let uri = '';
            const uriBytes = uriResult?.[0]?.result?.[0]?.result?.Ok;
            if (uriBytes && uriBytes.length > 0) {
                uri = new TextDecoder().decode(new Uint8Array(uriBytes));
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

            // Get XP with retry mechanism
            let xp = 0;
            let xpRetries = 3;
            while (xpRetries > 0) {
                try {
                    const xpResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        targetFunction: 'tokenXP',
                        parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                    });
                    console.log('XP result:', JSON.stringify(xpResult));

                    const xpBytes = xpResult?.[0]?.result?.[0]?.result?.Ok;
                    if (xpBytes && xpBytes.length >= 8) {
                        xp = Number(new DataView(new Uint8Array(xpBytes).buffer).getBigUint64(0, true));
                        console.log('Parsed XP:', xp);
                        break;
                    }
                } catch (e) {
                    console.warn('XP read attempt failed:', e);
                }
                xpRetries--;
                if (xpRetries > 0) await new Promise(r => setTimeout(r, 1000));
            }

            // Get Stats from contract (updated by train function)
            let contractStats = null;
            try {
                const statsResult = await web3.contract.readSmartContract({
                    maxGas: 100000000,
                    targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                    targetFunction: 'getStats',
                    parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                });

                const statsBytes = statsResult?.[0]?.result?.[0]?.result?.Ok;
                if (statsBytes && statsBytes.length > 0) {
                    const statsStr = new TextDecoder().decode(new Uint8Array(statsBytes));
                    console.log('Contract stats:', statsStr);
                    try {
                        contractStats = JSON.parse(statsStr);
                    } catch (e) {
                        console.warn('Parse stats error:', e);
                    }
                }
            } catch (e) {
                console.warn('Get stats error:', e);
            }

            // Check listing status
            let listing = { isListed: false, price: 0, seller: '' };
            try {
                const listingResult = await web3.contract.readSmartContract({
                    maxGas: 100000000,
                    targetAddress: MASSA_CONTRACTS.MARKETPLACE_CONTRACT,
                    targetFunction: 'getListing',
                    parameter: [{ type: web3.contract.types.U64, value: tokenId }]
                });

                const listingBytes = listingResult?.[0]?.result?.[0]?.result?.Ok;
                if (listingBytes && listingBytes.length > 0) {
                    const listingStr = new TextDecoder().decode(new Uint8Array(listingBytes));
                    console.log('Listing data:', listingStr);
                    if (listingStr && listingStr.includes(',')) {
                        const parts = listingStr.split(',');
                        // Format: "seller,price,listedAt" (3 parts) or "seller,price,listedAt,active" (4 parts)
                        if (parts.length >= 3) {
                            let isActive = true;
                            // If 4 parts, check active flag
                            if (parts.length >= 4) {
                                isActive = parts[3].trim() === '1';
                            }

                            if (isActive) {
                                listing = {
                                    isListed: true,
                                    price: parseInt(parts[1]) || 0,
                                    seller: parts[0]
                                };
                            }
                        }
                    }
                }
            } catch (e) {
                console.warn('Listing check error:', e);
            }
            setListingInfo(listing);

            // Compare addresses (case-insensitive and trim whitespace)
            const isOwner = owner && account &&
                owner.trim().toLowerCase() === account.trim().toLowerCase();

            console.log('Owner check:', { owner, account, isOwner });

            setNft({
                id: tokenId,
                owner,
                uri,
                xp,
                isOwner,
                contractStats, // Stats from contract (updated by train)
                ...metadata
            });
            setLoading(false);
            setRefreshing(false);

        } catch (err) {
            console.error('Load NFT error:', err);
            setError(err.message);
            setLoading(false);
            setRefreshing(false);
        }
    };

    const getCreatureEmoji = (type) => {
        const types = {
            cat: '🐱', rabbit: '🐰', wolf: '🐺', fox: '🦊',
            dragon: '🐉', phoenix: '🔥', unicorn: '🦄', griffin: '🦅'
        };
        return types[type?.toLowerCase()] || '🐉';
    };

    const getRarityColor = (rarity) => {
        const colors = {
            common: 'from-slate-400 to-slate-600',
            uncommon: 'from-green-400 to-green-600',
            rare: 'from-blue-400 to-blue-600',
            epic: 'from-purple-400 to-purple-600',
            legendary: 'from-yellow-400 to-yellow-600'
        };
        return colors[rarity?.toLowerCase()] || 'from-slate-400 to-slate-600';
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin text-4xl mb-4">⟳</div>
                    <p className="text-slate-400">Loading NFT...</p>
                </div>
            </div>
        );
    }

    if (error || !nft) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="text-6xl mb-4">❌</div>
                    <h2 className="text-2xl font-bold mb-2">NFT Not Found</h2>
                    <p className="text-slate-400 mb-4">{error || 'This NFT does not exist'}</p>
                    <Link to="/explore" className="text-primary-400 hover:text-primary-300">
                        ← Back to Explorer
                    </Link>
                </div>
            </div>
        );
    }

    const level = nft.attributes?.find(a => a.trait_type === 'Level')?.value || 1;

    // Use contract stats if available, otherwise fall back to metadata
    const getStatValue = (statName) => {
        const statKey = statName.toLowerCase();
        if (nft.contractStats && nft.contractStats[statKey] !== undefined) {
            return nft.contractStats[statKey];
        }
        return nft.attributes?.find(a => a.trait_type === statName)?.value || 5;
    };

    const stats = ['Strength', 'Intelligence', 'Speed', 'Endurance', 'Luck'].map(stat => ({
        name: stat,
        value: getStatValue(stat)
    }));

    return (
        <div className="py-12 px-4">
            <div className="max-w-4xl mx-auto">
                {/* Back Link */}
                <Link to="/explore" className="text-slate-400 hover:text-white mb-6 inline-block">
                    ← Back to Explorer
                </Link>

                {/* Refresh Button */}
                <button
                    onClick={() => loadNFTDetail(true)}
                    disabled={refreshing}
                    className="ml-4 px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm disabled:opacity-50"
                >
                    {refreshing ? '⟳ Refreshing...' : '🔄 Refresh Data'}
                </button>

                <div className="grid md:grid-cols-2 gap-8 mt-6">
                    {/* NFT Image */}
                    <div className={`aspect-square rounded-2xl bg-gradient-to-br ${getRarityColor(nft.rarity)} p-1`}>
                        <div className="w-full h-full bg-slate-900 rounded-2xl flex items-center justify-center">
                            <span className="text-9xl">{getCreatureEmoji(nft.creatureType)}</span>
                        </div>
                    </div>

                    {/* NFT Info */}
                    <div className="space-y-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-3xl font-bold">{nft.name}</h1>
                                {nft.isOwner && (
                                    <span className="px-3 py-1 bg-primary-500 rounded-full text-sm font-bold">
                                        YOURS
                                    </span>
                                )}
                            </div>
                            <p className="text-slate-400">{nft.description}</p>
                        </div>

                        {/* Rarity & Level */}
                        <div className="flex gap-4">
                            <div className={`px-4 py-2 rounded-lg bg-gradient-to-r ${getRarityColor(nft.rarity)}`}>
                                <span className="font-bold capitalize">{nft.rarity || 'Common'}</span>
                            </div>
                            <div className="px-4 py-2 rounded-lg bg-slate-800">
                                <span className="font-bold">Level {level}</span>
                            </div>
                            <div className={`px-4 py-2 rounded-lg bg-slate-800 ${refreshing ? 'animate-pulse' : ''}`}>
                                <span className="font-bold">
                                    {refreshing && '⟳ '}
                                    {nft.xp} XP
                                </span>
                            </div>
                        </div>

                        {/* Owner */}
                        <div className="glass rounded-xl p-4">
                            <div className="text-sm text-slate-400 mb-1">Owner</div>
                            <div className="font-mono text-sm break-all">{nft.owner}</div>
                        </div>

                        {/* Stats */}
                        <div className="glass rounded-xl p-4">
                            <h3 className="font-bold mb-4">Stats</h3>
                            <div className="space-y-3">
                                {stats.map(stat => (
                                    <div key={stat.name}>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span>{stat.name}</span>
                                            <span>{stat.value}/100</span>
                                        </div>
                                        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full"
                                                style={{ width: `${stat.value}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Traits */}
                        {nft.traits && nft.traits.length > 0 && (
                            <div className="glass rounded-xl p-4">
                                <h3 className="font-bold mb-3">Traits</h3>
                                <div className="flex gap-2 flex-wrap">
                                    {nft.traits.map((trait, i) => (
                                        <span key={i} className="text-2xl">{trait}</span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Listing Status */}
                        {listingInfo?.isListed && (
                            <div className="glass rounded-xl p-4 border-2 border-green-500/50 bg-green-500/10">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm text-green-400 font-semibold mb-1">🏷️ Listed for Sale</div>
                                        <div className="text-2xl font-bold text-green-400">
                                            💰 {(listingInfo.price / 1e9).toFixed(2)} MAS
                                        </div>
                                    </div>
                                    {nft.isOwner && (
                                        <button
                                            onClick={handleCancelListing}
                                            disabled={actionLoading}
                                            className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg font-semibold disabled:opacity-50"
                                        >
                                            {actionLoading ? '⟳' : '❌'} Cancel
                                        </button>
                                    )}
                                    {!nft.isOwner && isConnected && (
                                        <button
                                            onClick={handleBuyNFT}
                                            disabled={actionLoading}
                                            className="px-6 py-3 bg-green-500 hover:bg-green-600 rounded-lg font-semibold disabled:opacity-50"
                                        >
                                            {actionLoading ? '⟳' : '🛒'} Buy Now
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Feed & Train Actions */}
                        {nft.isOwner && (
                            <div className="glass rounded-xl p-4">
                                <h3 className="font-bold mb-4">🎮 Actions</h3>

                                {/* Feed Section */}
                                <div className="mb-4">
                                    <div className="text-sm text-slate-400 mb-2">🍖 Feed (Gain XP)</div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <button
                                            onClick={() => handleFeed(0)}
                                            disabled={actionLoading}
                                            className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-semibold disabled:opacity-50"
                                        >
                                            🥬 Basic<br /><span className="text-xs">+10 XP (0.01 MAS)</span>
                                        </button>
                                        <button
                                            onClick={() => handleFeed(1)}
                                            disabled={actionLoading}
                                            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-semibold disabled:opacity-50"
                                        >
                                            🍖 Premium<br /><span className="text-xs">+25 XP (0.01 MAS)</span>
                                        </button>
                                        <button
                                            onClick={() => handleFeed(2)}
                                            disabled={actionLoading}
                                            className="px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm font-semibold disabled:opacity-50"
                                        >
                                            ✨ Legendary<br /><span className="text-xs">+50 XP (0.01 MAS)</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Train Section */}
                                <div className="mb-4">
                                    <div className="text-sm text-slate-400 mb-2">💪 Train (Boost Stats + 20 XP)</div>
                                    <div className="grid grid-cols-5 gap-2">
                                        <button
                                            onClick={() => handleTrain(0)}
                                            disabled={actionLoading}
                                            className="px-2 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-xs font-semibold disabled:opacity-50"
                                        >
                                            💪<br />STR
                                        </button>
                                        <button
                                            onClick={() => handleTrain(1)}
                                            disabled={actionLoading}
                                            className="px-2 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-xs font-semibold disabled:opacity-50"
                                        >
                                            🧠<br />INT
                                        </button>
                                        <button
                                            onClick={() => handleTrain(2)}
                                            disabled={actionLoading}
                                            className="px-2 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg text-xs font-semibold disabled:opacity-50"
                                        >
                                            ⚡<br />SPD
                                        </button>
                                        <button
                                            onClick={() => handleTrain(3)}
                                            disabled={actionLoading}
                                            className="px-2 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-semibold disabled:opacity-50"
                                        >
                                            🛡️<br />END
                                        </button>
                                        <button
                                            onClick={() => handleTrain(4)}
                                            disabled={actionLoading}
                                            className="px-2 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-xs font-semibold disabled:opacity-50"
                                        >
                                            🍀<br />LCK
                                        </button>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1 text-center">Cost: 0.02 MAS per training</div>
                                </div>
                            </div>
                        )}

                        {/* Stake & Sell Actions */}
                        {nft.isOwner && !listingInfo?.isListed && (
                            <div className="flex gap-3">
                                <button
                                    onClick={handleStake}
                                    disabled={actionLoading}
                                    className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 rounded-xl font-semibold disabled:opacity-50"
                                >
                                    {actionLoading ? '⟳' : '📊'} Stake
                                </button>
                                <button
                                    onClick={() => setShowListModal(true)}
                                    disabled={actionLoading}
                                    className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-semibold disabled:opacity-50"
                                >
                                    💰 List for Sale
                                </button>
                            </div>
                        )}

                        {/* Metadata Link */}
                        {nft.uri && (
                            <div className="text-center">
                                <a
                                    href={nft.uri.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm text-slate-500 hover:text-primary-400"
                                >
                                    View Metadata on IPFS →
                                </a>
                            </div>
                        )}
                    </div>
                </div>

                {/* List for Sale Modal */}
                {showListModal && (
                    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4" onClick={() => setShowListModal(false)}>
                        <div className="glass-strong rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
                            <h3 className="text-xl font-bold mb-4">List NFT for Sale</h3>
                            <p className="text-slate-400 mb-4">Set a price in MAS for your NFT</p>

                            <div className="mb-4">
                                <label className="block text-sm text-slate-400 mb-2">Price (MAS)</label>
                                <input
                                    type="number"
                                    value={listPrice}
                                    onChange={(e) => setListPrice(e.target.value)}
                                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl focus:border-primary-500 focus:outline-none"
                                    placeholder="1.0"
                                    min="0.01"
                                    step="0.01"
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowListModal(false)}
                                    className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-semibold"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleListForSale}
                                    disabled={actionLoading}
                                    className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 rounded-xl font-semibold disabled:opacity-50"
                                >
                                    {actionLoading ? 'Listing...' : 'List Now'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    // Helper: Serialize u8 to bytes
    function u8ToBytes(value) {
        return new Uint8Array([value]);
    }

    async function handleFeed(foodType) {
        if (!isConnected || !nft) {
            alert('Please connect your Bearby wallet first!');
            return;
        }

        const foodNames = ['Basic Food 🥬', 'Premium Food 🍖', 'Legendary Food ✨'];
        const xpGains = [10, 25, 50];

        if (!confirm(`Feed ${foodNames[foodType]} to gain +${xpGains[foodType]} XP?\nCost: 0.01 MAS`)) return;

        setActionLoading(true);
        try {
            // Serialize args: tokenId (u64) + foodType (u8)
            const serializedArgs = serializeArgs(
                u64ToBytes(nft.id),
                u8ToBytes(foodType)
            );

            console.log('🍖 Feeding NFT:', nft.id, 'with food type:', foodType);

            await executeTransaction({
                title: '🍖 Feeding NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: `Fed! +${xpGains[foodType]} XP gained! Refreshing data...`,
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 10000000, // 0.01 MAS
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        functionName: 'feed',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    // Massa needs more time for finality - reload multiple times
                    console.log('Feed success, scheduling reloads...');
                    setTimeout(() => loadNFTDetail(true), 3000);  // First reload after 3s
                    setTimeout(() => loadNFTDetail(true), 8000);  // Second reload after 8s
                    setTimeout(() => loadNFTDetail(true), 15000); // Third reload after 15s for finality
                }
            });
        } finally {
            setActionLoading(false);
        }
    }

    async function handleTrain(statType) {
        if (!isConnected || !nft) {
            alert('Please connect your Bearby wallet first!');
            return;
        }

        const statNames = ['Strength 💪', 'Intelligence 🧠', 'Speed ⚡', 'Endurance 🛡️', 'Luck 🍀'];

        if (!confirm(`Train ${statNames[statType]}?\nCost: 0.02 MAS\nGain: +20 XP`)) return;

        setActionLoading(true);
        try {
            // Serialize args: tokenId (u64) + statType (u8)
            const serializedArgs = serializeArgs(
                u64ToBytes(nft.id),
                u8ToBytes(statType)
            );

            console.log('💪 Training NFT:', nft.id, 'stat:', statType);

            await executeTransaction({
                title: '💪 Training NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: `Trained ${statNames[statType]}! +20 XP gained! Refreshing data...`,
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 20000000, // 0.02 MAS
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        functionName: 'train',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    // Massa needs more time for finality - reload multiple times
                    console.log('Train success, scheduling reloads...');
                    setTimeout(() => loadNFTDetail(true), 3000);  // First reload after 3s
                    setTimeout(() => loadNFTDetail(true), 8000);  // Second reload after 8s
                    setTimeout(() => loadNFTDetail(true), 15000); // Third reload after 15s for finality
                }
            });
        } finally {
            setActionLoading(false);
        }
    }

    async function handleStake() {
        if (!isConnected || !nft) {
            console.error('❌ Stake failed: not connected or no NFT', { isConnected, nft });
            alert('Please connect your Bearby wallet first!');
            return;
        }

        if (!web3) {
            console.error('❌ Stake failed: web3 not available');
            alert('Bearby wallet not detected. Please install Bearby from https://bearby.io');
            return;
        }

        setActionLoading(true);
        try {
            // Serialize args: tokenId (u64)
            const serializedArgs = serializeArgs(u64ToBytes(nft.id));
            console.log('📊 Staking NFT:', nft.id);
            console.log('📍 Staking Contract:', MASSA_CONTRACTS.STAKING_CONTRACT);
            console.log('📦 Serialized args:', serializedArgs);

            await executeTransaction({
                title: '📊 Staking NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'NFT staked successfully!',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 100000000,
                        targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                        functionName: 'stake',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    setTimeout(() => navigate('/staking'), 2000);
                }
            });
        } finally {
            setActionLoading(false);
        }
    }

    async function handleListForSale() {
        if (!isConnected || !nft || !listPrice) return;

        setActionLoading(true);
        setShowListModal(false);

        try {
            const priceInNanoMAS = Math.floor(parseFloat(listPrice) * 1e9);

            // Serialize args: tokenId (u64) + price (u64)
            const serializedArgs = serializeArgs(
                u64ToBytes(nft.id),
                u64ToBytes(priceInNanoMAS)
            );

            console.log('Listing NFT:', nft.id, 'for price:', priceInNanoMAS, 'nanoMAS');
            console.log('Serialized args:', serializedArgs);

            await executeTransaction({
                title: '💰 Listing NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: `Listed for ${listPrice} MAS!`,
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 100000000,
                        targetAddress: MASSA_CONTRACTS.MARKETPLACE_CONTRACT,
                        functionName: 'listForSale',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    setTimeout(loadNFTDetail, 2000);
                }
            });
        } finally {
            setActionLoading(false);
        }
    }

    async function handleCancelListing() {
        if (!isConnected || !nft) return;

        if (!confirm('Are you sure you want to cancel this listing?')) return;

        setActionLoading(true);
        try {
            // Serialize args: tokenId (u64)
            const serializedArgs = serializeArgs(u64ToBytes(nft.id));

            await executeTransaction({
                title: '❌ Cancelling Listing',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'Listing cancelled!',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 0,
                        targetAddress: MASSA_CONTRACTS.MARKETPLACE_CONTRACT,
                        functionName: 'cancelListing',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    setTimeout(loadNFTDetail, 2000);
                }
            });
        } finally {
            setActionLoading(false);
        }
    }

    async function handleBuyNFT() {
        if (!isConnected || !nft || !listingInfo?.isListed) {
            console.error('❌ Buy failed: not connected, no NFT, or not listed', { isConnected, nft, listingInfo });
            alert('Please connect your Bearby wallet first!');
            return;
        }

        if (!web3) {
            console.error('❌ Buy failed: web3 not available');
            alert('Bearby wallet not detected. Please install Bearby from https://bearby.io');
            return;
        }

        const priceInMAS = (listingInfo.price / 1e9).toFixed(2);
        if (!confirm(`Buy this NFT for ${priceInMAS} MAS?`)) return;

        setActionLoading(true);
        try {
            // Serialize args: tokenId (u64)
            const serializedArgs = serializeArgs(u64ToBytes(nft.id));
            console.log('🛒 Buying NFT:', nft.id);
            console.log('💰 Price:', listingInfo.price, 'nanoMAS (', priceInMAS, 'MAS)');
            console.log('📍 Marketplace Contract:', MASSA_CONTRACTS.MARKETPLACE_CONTRACT);
            console.log('📦 Serialized args:', serializedArgs);

            await executeTransaction({
                title: '🛒 Buying NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: `NFT purchased for ${priceInMAS} MAS!`,
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: listingInfo.price,
                        targetAddress: MASSA_CONTRACTS.MARKETPLACE_CONTRACT,
                        functionName: 'buyNFT',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    setTimeout(loadNFTDetail, 2000);
                }
            });
        } finally {
            setActionLoading(false);
        }
    }
}
