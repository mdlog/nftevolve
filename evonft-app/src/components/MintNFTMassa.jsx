/**
 * MintNFT Component for Massa Network
 * 
 * This component handles NFT minting on Massa Network
 * Uses MAS instead of MATIC
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useContract, useContractStats, useMint } from '../hooks/useContractMassa';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { generateInitialMetadata } from '../services/contractService';
import { uploadMetadataToIPFS } from '../services/ipfsService';
import { CURRENT_MASSA_NETWORK, formatMAS } from '../config/massa';

export default function MintNFTMassa() {
    const { account, isConnected, isCorrectNetwork, switchNetwork } = useMassaWeb3();
    const { contractWithSigner } = useContract();
    const { stats, loading: statsLoading } = useContractStats();
    const { mint, minting: isMinting } = useMint();

    const [minting, setMinting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(null);
    const [mintedTokenId, setMintedTokenId] = useState(null);
    const [mintStep, setMintStep] = useState('');

    const handleMint = async () => {
        if (!account) {
            setError('Please connect your wallet first');
            return;
        }

        if (!isCorrectNetwork) {
            setError(`Please switch to ${CURRENT_MASSA_NETWORK.name}`);
            return;
        }

        try {
            setMinting(true);
            setError(null);

            // Step 1: Generate metadata
            setMintStep('Generating metadata...');
            const nextTokenId = stats?.totalMinted || 0;
            const metadata = generateInitialMetadata(nextTokenId);

            // Step 2: Upload to IPFS
            setMintStep('Uploading to IPFS...');
            const uri = await uploadMetadataToIPFS(metadata);

            // Step 3: Mint
            setMintStep('Minting on Massa...');
            const result = await mint(uri);

            if (result.success) {
                setMintedTokenId(result.tokenId);
                setSuccess(true);
            }

            setMinting(false);
        } catch (err) {
            console.error('Mint error:', err);
            setError(err.message || 'Minting failed');
            setMinting(false);
        }
    };

    const handleClose = () => {
        setSuccess(false);
        setError(null);
        setMintedTokenId(null);
        setMintStep('');
    };

    // Not connected state
    if (!isConnected) {
        return (
            <div className="text-center py-12">
                <div className="text-6xl mb-4">🔗</div>
                <h3 className="text-xl font-semibold mb-2">Connect Your Wallet</h3>
                <p className="text-slate-400">Connect to mint NFTs on Massa Network</p>
            </div>
        );
    }

    // Wrong network state
    if (!isCorrectNetwork) {
        return (
            <div className="text-center py-12">
                <div className="text-6xl mb-4">⚠️</div>
                <h3 className="text-xl font-semibold mb-2">Wrong Network</h3>
                <p className="text-slate-400 mb-4">Please switch to {CURRENT_MASSA_NETWORK.name}</p>
                <button
                    onClick={switchNetwork}
                    className="px-6 py-3 bg-primary-500 hover:bg-primary-600 rounded-xl font-semibold"
                >
                    Switch Network
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto">
            {/* Network Badge */}
            <div className="mb-4 flex justify-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/20 border border-green-500/30 rounded-full text-sm">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                    <span className="text-green-400">{CURRENT_MASSA_NETWORK.name}</span>
                </div>
            </div>

            {/* Mint Card */}
            <div className="glass-strong rounded-2xl border border-slate-700/50 p-8">
                <h2 className="text-3xl font-bold mb-6 text-center">
                    Mint Your <span className="text-gradient">EvoNFT</span>
                    <span className="block text-sm font-normal text-slate-400 mt-1">on Massa</span>
                </h2>

                {/* Preview */}
                <div className="mb-8">
                    <div className="aspect-square bg-gradient-to-br from-primary-500/20 to-accent-500/20 rounded-2xl border-2 border-primary-500/30 flex items-center justify-center animate-float">
                        <div className="text-9xl">🐉</div>
                    </div>
                </div>

                {/* Stats */}
                {!statsLoading && stats && (
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                            <div className="text-2xl font-bold text-primary-400">
                                {stats.totalMinted || 0}/{stats.maxSupply || 10000}
                            </div>
                            <div className="text-sm text-slate-400">Minted</div>
                        </div>
                        <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                            <div className="text-2xl font-bold text-accent-400">
                                {stats.mintPrice || '0.1'} MAS
                            </div>
                            <div className="text-sm text-slate-400">Price</div>
                        </div>
                    </div>
                )}

                {/* Info */}
                <div className="mb-6 p-4 bg-slate-800/50 rounded-lg">
                    <h4 className="font-semibold mb-2">What You'll Get:</h4>
                    <ul className="space-y-2 text-sm text-slate-300">
                        <li>✅ Unique EvoNFT with random traits</li>
                        <li>✅ Starting at Level 1</li>
                        <li>✅ Base stats ready to evolve</li>
                        <li>✅ Autonomous evolution on Massa!</li>
                        <li>✅ Stored permanently on IPFS</li>
                    </ul>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg">
                        <p className="text-red-400 text-sm">{error}</p>
                    </div>
                )}

                {/* Mint Button */}
                <button
                    onClick={handleMint}
                    disabled={minting || statsLoading}
                    className="w-full px-8 py-4 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 rounded-xl font-bold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
                >
                    {minting ? (
                        <span className="flex items-center justify-center gap-2">
                            <span className="animate-spin">⟳</span>
                            {mintStep || 'Minting...'}
                        </span>
                    ) : (
                        `Mint for ${stats?.mintPrice || '0.1'} MAS`
                    )}
                </button>

                {/* Progress */}
                {minting && mintStep && (
                    <div className="mt-4 text-center text-sm text-slate-400">
                        <span className="animate-pulse">{mintStep}</span>
                    </div>
                )}
            </div>

            {/* Success Modal */}
            <AnimatePresence>
                {success && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
                        onClick={handleClose}
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            className="glass-strong rounded-2xl border border-primary-500/50 p-8 max-w-md w-full"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="text-center">
                                <div className="text-6xl mb-4 animate-bounce">🎉</div>
                                <h3 className="text-2xl font-bold mb-2">Success!</h3>
                                <p className="text-slate-300 mb-6">
                                    Your EvoNFT has been minted on Massa!
                                </p>

                                {mintedTokenId !== null && (
                                    <div className="mb-6 p-4 bg-slate-800/50 rounded-lg">
                                        <div className="text-sm text-slate-400 mb-1">Token ID</div>
                                        <div className="text-2xl font-bold text-gradient">#{mintedTokenId}</div>
                                    </div>
                                )}

                                <div className="flex gap-3">
                                    <button
                                        onClick={handleClose}
                                        className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg"
                                    >
                                        Close
                                    </button>
                                    <a
                                        href={`/nft/${mintedTokenId}`}
                                        className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 rounded-lg font-semibold text-center"
                                    >
                                        View NFT
                                    </a>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export { MintNFTMassa };
