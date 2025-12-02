/**
 * Home Page for Massa Network
 * Simplified version without Polygon dependencies
 */

import { Link } from 'react-router-dom';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { MASSA_CONTRACTS } from '../config/massa';

export default function HomeMassa() {
    const { isConnected, account } = useMassaWeb3();

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="relative py-20 px-4">
                <div className="max-w-6xl mx-auto text-center">
                    <h1 className="text-5xl md:text-7xl font-bold mb-6">
                        <span className="text-gradient">EvoNFT</span>
                        <span className="block text-2xl md:text-3xl text-slate-400 mt-2">
                            on Massa Network
                        </span>
                    </h1>

                    <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
                        Evolving Digital Companions with Autonomous Smart Contracts
                    </p>

                    <div className="flex flex-wrap justify-center gap-4 mb-12">
                        <Link
                            to="/mint"
                            className="px-8 py-4 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 rounded-xl font-bold text-lg transition-all hover:scale-105"
                        >
                            🎨 Mint NFT
                        </Link>
                        <Link
                            to="/explore"
                            className="px-8 py-4 glass hover:glass-strong rounded-xl font-bold text-lg transition-all hover:scale-105 border border-slate-700"
                        >
                            🔍 Explore
                        </Link>
                    </div>

                    {/* Connection Status */}
                    <div className="glass rounded-2xl p-6 max-w-md mx-auto">
                        {isConnected ? (
                            <div className="text-center">
                                <div className="text-green-400 text-lg mb-2">✅ Connected</div>
                                <div className="font-mono text-sm text-slate-400 break-all">
                                    {account}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center text-slate-400">
                                Connect your wallet to get started
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="py-16 px-4">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-3xl font-bold text-center mb-12">
                        Why <span className="text-gradient">Massa</span>?
                    </h2>

                    <div className="grid md:grid-cols-3 gap-6">
                        <FeatureCard
                            icon="⚡"
                            title="Autonomous SC"
                            description="Smart contracts that can execute automatically without external triggers"
                        />
                        <FeatureCard
                            icon="💰"
                            title="Low Fees"
                            description="Minimal transaction costs for minting, trading, and evolving"
                        />
                        <FeatureCard
                            icon="🔒"
                            title="Decentralized"
                            description="True decentralization with thousands of nodes"
                        />
                    </div>
                </div>
            </section>

            {/* Contract Info */}
            <section className="py-16 px-4">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-center mb-8">Deployed Contracts</h2>

                    <div className="space-y-4">
                        <ContractInfo
                            name="EvoNFT"
                            address={MASSA_CONTRACTS.NFT_CONTRACT}
                        />
                        <ContractInfo
                            name="Staking Pool"
                            address={MASSA_CONTRACTS.STAKING_CONTRACT}
                        />
                        <ContractInfo
                            name="Marketplace"
                            address={MASSA_CONTRACTS.MARKETPLACE_CONTRACT}
                        />
                        <ContractInfo
                            name="Breeding Lab"
                            address={MASSA_CONTRACTS.BREEDING_CONTRACT}
                        />
                    </div>
                </div>
            </section>
        </div>
    );
}

function FeatureCard({ icon, title, description }) {
    return (
        <div className="glass rounded-xl p-6 text-center hover:scale-105 transition-transform">
            <div className="text-4xl mb-4">{icon}</div>
            <h3 className="text-xl font-bold mb-2">{title}</h3>
            <p className="text-slate-400">{description}</p>
        </div>
    );
}

function ContractInfo({ name, address }) {
    if (!address) return null;

    return (
        <div className="glass rounded-lg p-4 flex justify-between items-center">
            <span className="font-semibold">{name}</span>
            <a
                href={`https://buildnet.massexplo.io/address/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-sm text-primary-400 hover:text-primary-300 truncate max-w-[300px]"
            >
                {address}
            </a>
        </div>
    );
}
