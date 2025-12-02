/**
 * Breeding Lab Page for Massa Network
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { useTransaction } from '../components/TransactionToast';
import { MASSA_CONTRACTS } from '../config/massa';

// Helper functions
function u64ToBytes(value) {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setBigUint64(0, BigInt(value), true);
    return new Uint8Array(buffer);
}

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

export default function BreedingMassa() {
    const { account, isConnected, web3 } = useMassaWeb3();
    const { executeTransaction } = useTransaction();

    const [myNFTs, setMyNFTs] = useState([]);
    const [pendingBreedings, setPendingBreedings] = useState([]);
    const [selectedParent1, setSelectedParent1] = useState(null);
    const [selectedParent2, setSelectedParent2] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [breedingFee, setBreedingFee] = useState(0.5);

    useEffect(() => {
        if (isConnected && account && web3) {
            loadData();
        } else {
            setLoading(false);
        }
    }, [isConnected, account, web3]);

    const loadData = async () => {
        try {
            setLoading(true);
            await Promise.all([loadMyNFTs(), loadPendingBreedings(), loadBreedingFee()]);
        } finally {
            setLoading(false);
        }
    };

    const loadBreedingFee = async () => {
        try {
            const result = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.BREEDING_CONTRACT,
                targetFunction: 'breedingFee',
                parameter: []
            });
            const bytes = result?.[0]?.result?.[0]?.result?.Ok;
            if (bytes && bytes.length >= 8) {
                const fee = Number(new DataView(new Uint8Array(bytes).buffer).getBigUint64(0, true));
                setBreedingFee(fee / 1e9);
            }
        } catch (e) {
            console.warn('Load breeding fee error:', e);
        }
    };

    const loadMyNFTs = async () => {
        try {
            // Get total minted
            const totalResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                targetFunction: 'totalMinted',
                parameter: []
            });

            let total = 0;
            const totalBytes = totalResult?.[0]?.result?.[0]?.result?.Ok;
            if (totalBytes && totalBytes.length >= 8) {
                total = Number(new DataView(new Uint8Array(totalBytes).buffer).getBigUint64(0, true));
            }

            // Find NFTs owned by user
            const nfts = [];
            for (let i = 0; i < total; i++) {
                const ownerResult = await web3.contract.readSmartContract({
                    maxGas: 100000000,
                    targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                    targetFunction: 'ownerOf',
                    parameter: Array.from(u64ToBytes(i))
                });

                const ownerBytes = ownerResult?.[0]?.result?.[0]?.result?.Ok;
                if (ownerBytes) {
                    const owner = new TextDecoder().decode(new Uint8Array(ownerBytes));
                    if (owner === account) {
                        // Check cooldown
                        const cdResult = await web3.contract.readSmartContract({
                            maxGas: 100000000,
                            targetAddress: MASSA_CONTRACTS.BREEDING_CONTRACT,
                            targetFunction: 'canBreed',
                            parameter: Array.from(u64ToBytes(i))
                        });
                        const canBreed = cdResult?.[0]?.result?.[0]?.result?.Ok?.[0] === 1;

                        nfts.push({ id: i, canBreed, name: `EvoNFT #${i}` });
                    }
                }
            }
            setMyNFTs(nfts);
        } catch (e) {
            console.error('Load NFTs error:', e);
        }
    };

    const loadPendingBreedings = async () => {
        try {
            const totalResult = await web3.contract.readSmartContract({
                maxGas: 100000000,
                targetAddress: MASSA_CONTRACTS.BREEDING_CONTRACT,
                targetFunction: 'totalBreedings',
                parameter: []
            });

            let total = 0;
            const bytes = totalResult?.[0]?.result?.[0]?.result?.Ok;
            if (bytes && bytes.length >= 8) {
                total = Number(new DataView(new Uint8Array(bytes).buffer).getBigUint64(0, true));
            }

            const breedings = [];
            for (let i = 0; i < total; i++) {
                const result = await web3.contract.readSmartContract({
                    maxGas: 100000000,
                    targetAddress: MASSA_CONTRACTS.BREEDING_CONTRACT,
                    targetFunction: 'getBreeding',
                    parameter: Array.from(u64ToBytes(i))
                });

                const dataBytes = result?.[0]?.result?.[0]?.result?.Ok;
                if (dataBytes && dataBytes.length > 0) {
                    const data = new TextDecoder().decode(new Uint8Array(dataBytes));
                    const parts = data.split(',');
                    if (parts.length >= 6 && parts[0] === account && parts[5] === '0') {
                        const hatchTime = parseInt(parts[4]);
                        const now = Math.floor(Date.now() / 1000);
                        breedings.push({
                            id: i,
                            parent1: parseInt(parts[1]),
                            parent2: parseInt(parts[2]),
                            hatchTime,
                            isReady: now >= hatchTime,
                            timeLeft: Math.max(0, hatchTime - now)
                        });
                    }
                }
            }
            setPendingBreedings(breedings);
        } catch (e) {
            console.error('Load breedings error:', e);
        }
    };

    const handleBreed = async () => {
        if (!selectedParent1 || !selectedParent2) {
            alert('Please select two parents');
            return;
        }
        if (selectedParent1.id === selectedParent2.id) {
            alert('Cannot breed same NFT');
            return;
        }

        setActionLoading(true);
        try {
            const args = serializeArgs(u64ToBytes(selectedParent1.id), u64ToBytes(selectedParent2.id));
            const feeInNano = Math.floor(breedingFee * 1e9);

            await executeTransaction({
                title: '🧬 Starting Breeding',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'Breeding started! Egg will hatch in 24 hours.',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 200000000,
                        coins: feeInNano,
                        targetAddress: MASSA_CONTRACTS.BREEDING_CONTRACT,
                        functionName: 'breed',
                        unsafeParameters: args
                    });
                },
                onSuccess: () => {
                    setSelectedParent1(null);
                    setSelectedParent2(null);
                    setTimeout(loadData, 2000);
                }
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleHatch = async (breedingId) => {
        setActionLoading(true);
        try {
            // Generate simple URI for offspring
            const newUri = `ipfs://offspring-${breedingId}-${Date.now()}`;
            const uriBytes = new TextEncoder().encode(newUri);
            const uriWithLength = new Uint8Array(4 + uriBytes.length);
            new DataView(uriWithLength.buffer).setUint32(0, uriBytes.length, true);
            uriWithLength.set(uriBytes, 4);

            const args = serializeArgs(u64ToBytes(breedingId), uriWithLength);

            await executeTransaction({
                title: '🥚 Hatching Egg',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'Egg hatched! New NFT minted!',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 300000000,
                        coins: 100000000, // 0.1 MAS for mint
                        targetAddress: MASSA_CONTRACTS.BREEDING_CONTRACT,
                        functionName: 'hatch',
                        unsafeParameters: args
                    });
                },
                onSuccess: () => setTimeout(loadData, 2000)
            });
        } finally {
            setActionLoading(false);
        }
    };

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        return `${h}h ${m}m`;
    };

    if (!isConnected) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="text-6xl mb-4">🔗</div>
                    <h2 className="text-2xl font-bold mb-2">Connect Wallet</h2>
                    <p className="text-slate-400">Connect your wallet to access Breeding Lab</p>
                </div>
            </div>
        );
    }

    return (
        <div className="py-12 px-4">
            <div className="max-w-6xl mx-auto">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold mb-2">
                        <span className="text-gradient">🧬 Breeding Lab</span>
                    </h1>
                    <p className="text-slate-400">Breed your NFTs to create unique offspring</p>
                </div>

                {/* Breeding Section */}
                <div className="glass rounded-2xl p-6 mb-8">
                    <h2 className="text-xl font-bold mb-4">Start New Breeding</h2>
                    <p className="text-slate-400 mb-4">Select two NFTs to breed. Cost: {breedingFee} MAS</p>

                    <div className="grid md:grid-cols-3 gap-6 items-center">
                        {/* Parent 1 */}
                        <div className="text-center">
                            <div className="text-sm text-slate-400 mb-2">Parent 1</div>
                            <select
                                value={selectedParent1?.id ?? ''}
                                onChange={(e) => setSelectedParent1(myNFTs.find(n => n.id === parseInt(e.target.value)))}
                                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl"
                            >
                                <option value="">Select NFT</option>
                                {myNFTs.filter(n => n.canBreed).map(nft => (
                                    <option key={nft.id} value={nft.id}>{nft.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Breed Button */}
                        <div className="text-center">
                            <div className="text-4xl mb-2">💕</div>
                            <button
                                onClick={handleBreed}
                                disabled={actionLoading || !selectedParent1 || !selectedParent2}
                                className="px-8 py-3 bg-gradient-to-r from-pink-500 to-purple-500 rounded-xl font-semibold disabled:opacity-50"
                            >
                                {actionLoading ? '⟳ Breeding...' : '🧬 Breed'}
                            </button>
                        </div>

                        {/* Parent 2 */}
                        <div className="text-center">
                            <div className="text-sm text-slate-400 mb-2">Parent 2</div>
                            <select
                                value={selectedParent2?.id ?? ''}
                                onChange={(e) => setSelectedParent2(myNFTs.find(n => n.id === parseInt(e.target.value)))}
                                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl"
                            >
                                <option value="">Select NFT</option>
                                {myNFTs.filter(n => n.canBreed && n.id !== selectedParent1?.id).map(nft => (
                                    <option key={nft.id} value={nft.id}>{nft.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Pending Eggs */}
                <div className="glass rounded-2xl p-6 mb-8">
                    <h2 className="text-xl font-bold mb-4">🥚 Pending Eggs ({pendingBreedings.length})</h2>

                    {loading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin text-3xl">⟳</div>
                        </div>
                    ) : pendingBreedings.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                            No pending eggs. Start breeding to create offspring!
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {pendingBreedings.map(egg => (
                                <div key={egg.id} className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                    <div className="text-center mb-3">
                                        <span className="text-5xl">{egg.isReady ? '🐣' : '🥚'}</span>
                                    </div>
                                    <div className="text-sm text-slate-400 mb-2">
                                        Parents: #{egg.parent1} + #{egg.parent2}
                                    </div>
                                    {egg.isReady ? (
                                        <button
                                            onClick={() => handleHatch(egg.id)}
                                            disabled={actionLoading}
                                            className="w-full px-4 py-2 bg-green-500 hover:bg-green-600 rounded-lg font-semibold disabled:opacity-50"
                                        >
                                            🐣 Hatch Now!
                                        </button>
                                    ) : (
                                        <div className="text-center text-yellow-400">
                                            ⏳ {formatTime(egg.timeLeft)} remaining
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* My NFTs */}
                <div className="glass rounded-2xl p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold">My NFTs ({myNFTs.length})</h2>
                        <button onClick={loadData} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm">
                            🔄 Refresh
                        </button>
                    </div>

                    {myNFTs.length === 0 ? (
                        <div className="text-center py-8">
                            <p className="text-slate-400 mb-4">No NFTs found. Mint some first!</p>
                            <Link to="/mint" className="px-6 py-3 bg-primary-500 rounded-xl font-semibold">
                                Mint NFT
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {myNFTs.map(nft => (
                                <div key={nft.id} className={`p-3 rounded-lg text-center ${nft.canBreed ? 'bg-green-500/20 border border-green-500/50' : 'bg-slate-800/50 border border-slate-700'}`}>
                                    <div className="text-2xl mb-1">🐉</div>
                                    <div className="text-sm font-semibold">{nft.name}</div>
                                    <div className={`text-xs ${nft.canBreed ? 'text-green-400' : 'text-red-400'}`}>
                                        {nft.canBreed ? '✅ Ready' : '⏳ Cooldown'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="mt-8 text-center text-sm text-slate-500">
                    <p>Breeding Contract: {MASSA_CONTRACTS.BREEDING_CONTRACT}</p>
                </div>
            </div>
        </div>
    );
}
