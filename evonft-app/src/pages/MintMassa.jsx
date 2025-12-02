/**
 * Mint Page for Massa Network
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { useTransaction } from '../components/TransactionToast';
import { MASSA_CONTRACTS, MASSA_PRICES } from '../config/massa';
import { generateInitialMetadata } from '../services/contractService';
import { uploadMetadataToIPFS } from '../services/ipfsService';

// Simple string to bytes encoder
function stringToBytes(str) {
    const encoder = new TextEncoder();
    return encoder.encode(str);
}

// Serialize string with length prefix (Massa format)
function serializeString(str) {
    const bytes = stringToBytes(str);
    const length = new Uint8Array(4);
    new DataView(length.buffer).setUint32(0, bytes.length, true);
    const result = new Uint8Array(4 + bytes.length);
    result.set(length);
    result.set(bytes, 4);
    return result;
}

// Combine multiple serialized values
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

export default function MintMassa() {
    const { account, isConnected, web3, callContract } = useMassaWeb3();
    const { executeTransaction } = useTransaction();

    const [minting, setMinting] = useState(false);
    const [mintStep, setMintStep] = useState('');
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(null);
    const [txHash, setTxHash] = useState(null);

    const handleMint = async () => {
        if (!isConnected || !account) {
            setError('Please connect your wallet first');
            return;
        }

        try {
            setMinting(true);
            setError(null);

            // Step 1: Generate metadata
            setMintStep('Generating metadata...');
            const metadata = generateInitialMetadata(Date.now());

            // Step 2: Upload to IPFS
            setMintStep('Uploading to IPFS...');
            const uri = await uploadMetadataToIPFS(metadata);
            console.log('📦 Metadata URI:', uri);

            // Step 3: Call mint function on contract
            setMintStep('Confirm in Bearby wallet...');

            // Serialize parameters
            const serializedArgs = serializeArgs(
                serializeString(account),
                serializeString(uri)
            );

            await executeTransaction({
                title: '🎨 Minting NFT',
                pendingMessage: 'Confirm in Bearby wallet...',
                successMessage: 'NFT minted successfully!',
                transaction: async () => {
                    return await web3.contract.call({
                        fee: 10000000,
                        maxGas: 500000000,
                        coins: 200000000,
                        targetAddress: MASSA_CONTRACTS.NFT_CONTRACT,
                        functionName: 'mint',
                        unsafeParameters: serializedArgs
                    });
                },
                onSuccess: (hash) => {
                    setTxHash(hash);
                    setSuccess(true);
                    setMinting(false);
                },
                onError: () => {
                    setMinting(false);
                }
            });

        } catch (err) {
            console.error('Mint error:', err);
            // Only show error if not user rejection (toast handles that)
            if (!err.message?.includes('reject') && !err.message?.includes('cancel')) {
                setError(err.message || 'Minting failed');
            }
            setMinting(false);
        }
    };

    if (!isConnected) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="text-6xl mb-4">🔗</div>
                    <h2 className="text-2xl font-bold mb-2">Connect Wallet</h2>
                    <p className="text-slate-400">Connect your Bearby wallet to mint NFTs</p>
                </div>
            </div>
        );
    }

    return (
        <div className="py-12 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold mb-2">
                        Mint <span className="text-gradient">EvoNFT</span>
                    </h1>
                    <p className="text-slate-400">Create your evolving digital companion on Massa</p>
                </div>

                {/* Mint Card */}
                <div className="glass-strong rounded-2xl border border-slate-700/50 p-8">
                    {/* Preview */}
                    <div className="mb-8">
                        <div className="aspect-square max-w-xs mx-auto bg-gradient-to-br from-primary-500/20 to-accent-500/20 rounded-2xl border-2 border-primary-500/30 flex items-center justify-center">
                            <div className="text-8xl animate-bounce">🐉</div>
                        </div>
                    </div>

                    {/* Info */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                            <div className="text-2xl font-bold text-primary-400">
                                {MASSA_PRICES.MINT_PRICE} MAS
                            </div>
                            <div className="text-sm text-slate-400">Mint Price</div>
                        </div>
                        <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                            <div className="text-2xl font-bold text-accent-400">10,000</div>
                            <div className="text-sm text-slate-400">Max Supply</div>
                        </div>
                    </div>

                    {/* Features */}
                    <div className="mb-6 p-4 bg-slate-800/50 rounded-lg">
                        <h4 className="font-semibold mb-2">What You'll Get:</h4>
                        <ul className="space-y-1 text-sm text-slate-300">
                            <li>✅ Unique EvoNFT with random traits</li>
                            <li>✅ Evolvable stats & abilities</li>
                            <li>✅ Stakeable for rewards</li>
                            <li>✅ Tradeable on marketplace</li>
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
                        disabled={minting}
                        className="w-full px-8 py-4 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 rounded-xl font-bold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
                    >
                        {minting ? (
                            <span className="flex items-center justify-center gap-2">
                                <span className="animate-spin">⟳</span>
                                {mintStep}
                            </span>
                        ) : (
                            `Mint for ${MASSA_PRICES.MINT_PRICE} MAS`
                        )}
                    </button>
                </div>

                {/* Success Modal */}
                <AnimatePresence>
                    {success && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
                            onClick={() => setSuccess(false)}
                        >
                            <motion.div
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                className="glass-strong rounded-2xl border border-primary-500/50 p-8 max-w-md w-full"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="text-center">
                                    <div className="text-6xl mb-4">🎉</div>
                                    <h3 className="text-2xl font-bold mb-2">Success!</h3>
                                    <p className="text-slate-300 mb-4">
                                        Your EvoNFT has been minted on Massa!
                                    </p>

                                    {txHash && (
                                        <a
                                            href={`https://buildnet.massexplo.io/operation/${txHash}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary-400 hover:text-primary-300 text-sm break-all"
                                        >
                                            View Transaction →
                                        </a>
                                    )}

                                    <button
                                        onClick={() => setSuccess(false)}
                                        className="mt-6 w-full px-4 py-2 bg-primary-500 hover:bg-primary-600 rounded-lg font-semibold"
                                    >
                                        Close
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
