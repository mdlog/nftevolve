/**
 * Staking Page for Massa Network
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { useTransaction } from '../components/TransactionToast';
import { MASSA_CONTRACTS } from '../config/massa';

export default function StakingMassa() {
    const { account, isConnected, web3 } = useMassaWeb3();
    const { executeTransaction } = useTransaction();

    const [totalStaked, setTotalStaked] = useState(0);
    const [myStakes, setMyStakes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState({});

    useEffect(() => {
        if (isConnected && account && web3) {
            loadStakingData();
        } else {
            setLoading(false);
        }
    }, [isConnected, account, web3]);

    const loadStakingData = async () => {
        try {
            setLoading(true);
            console.log('📊 Loading staking data for account:', account);

            // Read total staked
            const totalResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                targetFunction: 'totalStaked',
                parameter: []
            });

            let total = 0;
            try {
                const okBytes = totalResult?.[0]?.result?.[0]?.result?.Ok;
                if (okBytes && okBytes.length >= 8) {
                    total = Number(new DataView(new Uint8Array(okBytes).buffer).getBigUint64(0, true));
                }
            } catch (e) {
                console.warn('Parse total staked error:', e);
            }
            setTotalStaked(total);
            console.log('📊 Total staked:', total);

            // Get user's staked tokens - try multiple serialization formats
            let userStakesResult;

            // Method 1: String with length prefix (u32 little-endian)
            const addressBytes = new TextEncoder().encode(account);
            const addressWithLength = new Uint8Array(4 + addressBytes.length);
            new DataView(addressWithLength.buffer).setUint32(0, addressBytes.length, true);
            addressWithLength.set(addressBytes, 4);

            console.log('📤 Calling getUserStakes with address:', account);
            console.log('📤 Serialized (with length):', Array.from(addressWithLength));

            userStakesResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                targetFunction: 'getUserStakes',
                parameter: Array.from(addressWithLength)
            });

            console.log('📥 User stakes raw result:', JSON.stringify(userStakesResult));

            let stakedTokenIds = [];
            try {
                // Try to extract bytes from various response formats
                let okBytes = userStakesResult?.[0]?.result?.[0]?.result?.Ok;

                // Alternative paths
                if (!okBytes) okBytes = userStakesResult?.result?.Ok;
                if (!okBytes) okBytes = userStakesResult?.[0]?.result?.Ok;
                if (!okBytes && userStakesResult?.[0]?.result?.[0]?.returnValue) {
                    okBytes = userStakesResult[0].result[0].returnValue;
                }

                console.log('📥 User stakes okBytes:', okBytes);

                if (okBytes && okBytes.length > 0) {
                    // Try parsing as direct string (no length prefix)
                    let stakesString = new TextDecoder().decode(new Uint8Array(okBytes));
                    console.log('📥 Stakes string (raw):', stakesString);

                    // If starts with length bytes, skip them
                    if (okBytes.length > 4) {
                        const possibleLength = new DataView(new Uint8Array(okBytes.slice(0, 4)).buffer).getUint32(0, true);
                        if (possibleLength === okBytes.length - 4) {
                            // Has length prefix, skip it
                            stakesString = new TextDecoder().decode(new Uint8Array(okBytes.slice(4)));
                            console.log('📥 Stakes string (after length prefix):', stakesString);
                        }
                    }

                    if (stakesString && stakesString.length > 0 && stakesString !== '[]' && stakesString !== '') {
                        // Parse comma-separated IDs
                        stakedTokenIds = stakesString
                            .replace(/[\[\]]/g, '') // Remove brackets if any
                            .split(',')
                            .map(id => parseInt(id.trim()))
                            .filter(id => !isNaN(id) && id >= 0);
                    }
                }
            } catch (e) {
                console.warn('Parse user stakes error:', e);
            }

            console.log('✅ Staked token IDs:', stakedTokenIds);

            // Load details for each staked NFT
            const stakes = [];
            for (const tokenId of stakedTokenIds) {
                try {
                    console.log(`📊 Loading details for staked NFT #${tokenId}`);

                    // Serialize tokenId as u64 bytes
                    const tokenIdBytes = Array.from(u64ToBytes(tokenId));

                    // Get pending rewards
                    const rewardsResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                        targetFunction: 'getPendingRewards',
                        parameter: tokenIdBytes
                    });
                    console.log(`📥 Rewards result for #${tokenId}:`, JSON.stringify(rewardsResult));

                    // Get stake tier
                    const tierResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                        targetFunction: 'getStakeTier',
                        parameter: tokenIdBytes
                    });
                    console.log(`📥 Tier result for #${tokenId}:`, JSON.stringify(tierResult));

                    // Parse rewards - try multiple formats
                    let pendingXP = 0, pendingMAS = 0;
                    try {
                        let rewardsBytes = rewardsResult?.[0]?.result?.[0]?.result?.Ok;
                        if (!rewardsBytes) rewardsBytes = rewardsResult?.[0]?.result?.[0]?.returnValue;

                        if (rewardsBytes && rewardsBytes.length >= 16) {
                            pendingXP = Number(new DataView(new Uint8Array(rewardsBytes.slice(0, 8)).buffer).getBigUint64(0, true));
                            pendingMAS = Number(new DataView(new Uint8Array(rewardsBytes.slice(8, 16)).buffer).getBigUint64(0, true));
                        } else if (rewardsBytes && rewardsBytes.length > 0) {
                            // Try parsing as string "xp,mas"
                            const rewardsStr = new TextDecoder().decode(new Uint8Array(rewardsBytes));
                            console.log(`📥 Rewards string for #${tokenId}:`, rewardsStr);
                            const parts = rewardsStr.split(',');
                            if (parts.length >= 2) {
                                pendingXP = parseInt(parts[0]) || 0;
                                pendingMAS = parseInt(parts[1]) || 0;
                            }
                        }
                    } catch (e) {
                        console.warn('Parse rewards error:', e);
                    }

                    // Parse tier - try multiple formats
                    let tier = 'Bronze', bonus = 0;
                    try {
                        let tierBytes = tierResult?.[0]?.result?.[0]?.result?.Ok;
                        if (!tierBytes) tierBytes = tierResult?.[0]?.result?.[0]?.returnValue;

                        if (tierBytes && tierBytes.length > 0) {
                            // Try direct string first
                            let tierString = new TextDecoder().decode(new Uint8Array(tierBytes));
                            console.log(`📥 Tier string (raw) for #${tokenId}:`, tierString);

                            // If has length prefix, skip it
                            if (tierBytes.length > 4) {
                                const possibleLength = new DataView(new Uint8Array(tierBytes.slice(0, 4)).buffer).getUint32(0, true);
                                if (possibleLength === tierBytes.length - 4) {
                                    tierString = new TextDecoder().decode(new Uint8Array(tierBytes.slice(4)));
                                }
                            }

                            const parts = tierString.split(',');
                            if (parts.length >= 2) {
                                tier = parts[0].trim();
                                bonus = parseInt(parts[1]) || 0;
                            } else if (parts.length === 1) {
                                tier = parts[0].trim();
                            }
                        }
                    } catch (e) {
                        console.warn('Parse tier error:', e);
                    }

                    // Get NFT metadata
                    const uriResult = await web3.contract.readSmartContract({
                        maxGas: 100000000,
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        targetFunction: 'tokenURI',
                        parameter: tokenIdBytes
                    });

                    let metadata = { name: `EvoNFT #${tokenId}`, creatureType: 'dragon' };
                    try {
                        let uriBytes = uriResult?.[0]?.result?.[0]?.result?.Ok;
                        if (!uriBytes) uriBytes = uriResult?.[0]?.result?.[0]?.returnValue;

                        if (uriBytes && uriBytes.length > 0) {
                            const uri = new TextDecoder().decode(new Uint8Array(uriBytes));
                            console.log(`📥 URI for #${tokenId}:`, uri);
                            if (uri.startsWith('ipfs://')) {
                                const ipfsUrl = uri.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/');
                                const response = await fetch(ipfsUrl);
                                if (response.ok) {
                                    metadata = await response.json();
                                }
                            }
                        }
                    } catch (e) {
                        console.warn('Fetch metadata error:', e);
                    }

                    console.log(`✅ Loaded stake #${tokenId}: tier=${tier}, bonus=${bonus}, xp=${pendingXP}, mas=${pendingMAS}`);

                    stakes.push({
                        tokenId,
                        pendingXP,
                        pendingMAS: pendingMAS / 1e9,
                        tier,
                        bonus,
                        ...metadata
                    });
                } catch (e) {
                    console.warn(`Error loading stake ${tokenId}:`, e);
                    // Still add basic info even if details fail
                    stakes.push({
                        tokenId,
                        pendingXP: 0,
                        pendingMAS: 0,
                        tier: 'Bronze',
                        bonus: 0,
                        name: `EvoNFT #${tokenId}`,
                        creatureType: 'dragon'
                    });
                }
            }

            setMyStakes(stakes);
            setLoading(false);

        } catch (err) {
            console.error('Load staking error:', err);
            setLoading(false);
        }
    };

    // Helper: Serialize u64 to bytes (little-endian)
    const u64ToBytes = (value) => {
        const buffer = new ArrayBuffer(8);
        const view = new DataView(buffer);
        view.setBigUint64(0, BigInt(value), true);
        return new Uint8Array(buffer);
    };

    const handleClaim = async (tokenId) => {
        if (!isConnected) return;

        setActionLoading(prev => ({ ...prev, [tokenId]: true }));
        try {
            const serializedArgs = Array.from(u64ToBytes(tokenId));

            await executeTransaction({
                title: '🎁 Claiming Rewards',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'Rewards claimed!',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 0,
                        targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                        functionName: 'claimRewards',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    setTimeout(loadStakingData, 2000);
                }
            });
        } finally {
            setActionLoading(prev => ({ ...prev, [tokenId]: false }));
        }
    };

    const handleUnstake = async (tokenId) => {
        if (!isConnected) return;

        if (!confirm('Unstake this NFT? Pending rewards will be claimed.')) return;

        setActionLoading(prev => ({ ...prev, [tokenId]: true }));
        try {
            const serializedArgs = Array.from(u64ToBytes(tokenId));

            await executeTransaction({
                title: '📤 Unstaking NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'NFT unstaked!',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: 0,
                        targetAddress: MASSA_CONTRACTS.STAKING_CONTRACT,
                        functionName: 'unstake',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: () => {
                    setTimeout(loadStakingData, 2000);
                }
            });
        } finally {
            setActionLoading(prev => ({ ...prev, [tokenId]: false }));
        }
    };

    const getCreatureEmoji = (type) => {
        const types = {
            cat: '🐱', rabbit: '🐰', wolf: '🐺', fox: '🦊',
            dragon: '🐉', phoenix: '🔥', unicorn: '🦄', griffin: '🦅'
        };
        return types[type?.toLowerCase()] || '🐉';
    };

    if (!isConnected) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="text-6xl mb-4">🔗</div>
                    <h2 className="text-2xl font-bold mb-2">Connect Wallet</h2>
                    <p className="text-slate-400">Connect your wallet to view staking</p>
                </div>
            </div>
        );
    }

    return (
        <div className="py-12 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold mb-2">
                        <span className="text-gradient">Staking Pool</span>
                    </h1>
                    <p className="text-slate-400">Stake your EvoNFTs to earn rewards</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                    <StatCard icon="📊" title="Total Staked" value={totalStaked} suffix="NFTs" />
                    <StatCard icon="🎯" title="My Staked" value={myStakes.length} suffix="NFTs" />
                    <StatCard icon="💰" title="Daily Base" value="50 XP + 0.01 MAS" suffix="" />
                    <StatCard icon="🎁" title="Total Pending" value={myStakes.reduce((sum, s) => sum + s.pendingMAS, 0).toFixed(4)} suffix="MAS" />
                </div>

                {/* Tiers */}
                <div className="glass rounded-2xl p-6 mb-12">
                    <h2 className="text-xl font-bold mb-4">Staking Tiers</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <TierCard tier="Bronze" days="0-7" bonus="0%" />
                        <TierCard tier="Silver" days="8-30" bonus="+20%" />
                        <TierCard tier="Gold" days="31-89" bonus="+50%" />
                        <TierCard tier="Diamond" days="90+" bonus="+100%" />
                    </div>
                </div>

                {/* My Stakes */}
                <div className="glass rounded-2xl p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold">My Staked NFTs</h2>
                        <button onClick={loadStakingData} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm">
                            🔄 Refresh
                        </button>
                    </div>

                    {loading ? (
                        <div className="text-center py-12">
                            <div className="animate-spin text-3xl mb-4">⟳</div>
                            <p className="text-slate-400">Loading staked NFTs...</p>
                        </div>
                    ) : myStakes.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="text-6xl mb-4">📊</div>
                            <h3 className="text-xl font-bold mb-2">No NFTs Staked</h3>
                            <p className="text-slate-400 mb-6">Stake your EvoNFTs to start earning!</p>
                            <Link to="/my-nfts" className="inline-block px-8 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-xl font-semibold">
                                View My NFTs
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {myStakes.map((stake) => (
                                <StakeCard
                                    key={stake.tokenId}
                                    stake={stake}
                                    onClaim={handleClaim}
                                    onUnstake={handleUnstake}
                                    isLoading={actionLoading[stake.tokenId]}
                                    getCreatureEmoji={getCreatureEmoji}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <div className="mt-8 text-center text-sm text-slate-500">
                    <p>Staking Contract: {MASSA_CONTRACTS.STAKING_CONTRACT}</p>
                </div>
            </div>
        </div>
    );
}

function StatCard({ icon, title, value, suffix }) {
    return (
        <div className="glass rounded-xl p-6 text-center">
            <div className="text-3xl mb-2">{icon}</div>
            <div className="text-2xl font-bold text-primary-400">
                {value} {suffix && <span className="text-sm text-slate-400">{suffix}</span>}
            </div>
            <div className="text-slate-400">{title}</div>
        </div>
    );
}

function TierCard({ tier, days, bonus }) {
    const colors = {
        Bronze: 'from-amber-700 to-amber-900',
        Silver: 'from-slate-400 to-slate-600',
        Gold: 'from-yellow-400 to-yellow-600',
        Diamond: 'from-cyan-400 to-blue-500'
    };
    return (
        <div className={`rounded-lg p-4 bg-gradient-to-br ${colors[tier]} text-center`}>
            <div className="font-bold">{tier}</div>
            <div className="text-sm opacity-80">{days} days</div>
            <div className="text-lg font-bold mt-1">{bonus}</div>
        </div>
    );
}

function StakeCard({ stake, onClaim, onUnstake, isLoading, getCreatureEmoji }) {
    const getTierColor = (tier) => {
        const colors = { Bronze: 'text-amber-400', Silver: 'text-slate-300', Gold: 'text-yellow-400', Diamond: 'text-cyan-400' };
        return colors[tier] || 'text-slate-400';
    };

    return (
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
            <div className="aspect-square bg-gradient-to-br from-primary-500/20 to-accent-500/20 rounded-lg flex items-center justify-center mb-4">
                <span className="text-5xl">{getCreatureEmoji(stake.creatureType)}</span>
            </div>
            <div className="space-y-3">
                <div>
                    <h3 className="font-bold">{stake.name || `EvoNFT #${stake.tokenId}`}</h3>
                    <div className={`text-sm font-semibold ${getTierColor(stake.tier)}`}>
                        {stake.tier} Tier (+{stake.bonus}%)
                    </div>
                </div>
                <div className="bg-slate-900/50 rounded-lg p-3">
                    <div className="text-xs text-slate-400 mb-1">Pending Rewards</div>
                    <div className="text-sm">
                        <div>💎 {stake.pendingXP} XP</div>
                        <div>💰 {stake.pendingMAS.toFixed(4)} MAS</div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => onClaim(stake.tokenId)}
                        disabled={isLoading || (stake.pendingXP === 0 && stake.pendingMAS === 0)}
                        className="flex-1 px-3 py-2 bg-primary-500 hover:bg-primary-600 rounded-lg text-sm font-semibold disabled:opacity-50"
                    >
                        {isLoading ? '⟳' : '🎁'} Claim
                    </button>
                    <button
                        onClick={() => onUnstake(stake.tokenId)}
                        disabled={isLoading}
                        className="flex-1 px-3 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg text-sm font-semibold disabled:opacity-50"
                    >
                        📤 Unstake
                    </button>
                </div>
            </div>
        </div>
    );
}
