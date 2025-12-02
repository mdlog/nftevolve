/**
 * Navbar Component for Massa Network
 * Supports Bearby wallet and MetaMask (EVM mode)
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMassaWeb3 } from '../context/MassaWeb3Context';
import { CURRENT_MASSA_NETWORK } from '../config/massa';

export default function NavbarMassa() {
    const {
        account,
        isConnected,
        isConnecting,
        walletType,
        isCorrectNetwork,
        connectWallet,
        disconnectWallet,
        checkAvailableWallets,
        networkName
    } = useMassaWeb3();

    const [showWalletModal, setShowWalletModal] = useState(false);
    const [showMobileMenu, setShowMobileMenu] = useState(false);

    const truncateAddress = (address) => {
        if (!address) return '';
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    };

    const [wallets, setWallets] = useState({ bearby: false, metamask: false, massaStation: false });

    const handleConnect = async (walletChoice) => {
        try {
            await connectWallet(walletChoice);
            setShowWalletModal(false);
        } catch (error) {
            console.error('Connection error:', error);
            // Don't show alert, error is handled in context
        }
    };

    // Only check wallets when modal opens
    const handleOpenWalletModal = () => {
        setWallets(checkAvailableWallets());
        setShowWalletModal(true);
    };

    return (
        <>
            <nav className="glass-strong sticky top-0 z-50 border-b border-slate-700/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        {/* Logo - Left */}
                        <div className="flex items-center">
                            <Link to="/" className="flex items-center space-x-3 group">
                                <img
                                    src="/logo.png"
                                    alt="EvoNFT Logo"
                                    className="w-10 h-10 rounded-xl group-hover:scale-110 transition-transform duration-300 object-contain"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                    }}
                                />
                                <div className="flex flex-col">
                                    <span className="text-xl font-bold text-gradient">EvoNFT</span>
                                    <span className="text-xs text-slate-400">on Massa</span>
                                </div>
                            </Link>
                        </div>

                        {/* Desktop Navigation - Center */}
                        <div className="hidden md:flex items-center space-x-6">
                            <NavLink to="/explore">Explore</NavLink>
                            <NavLink to="/mint">Mint</NavLink>
                            <NavLink to="/staking">Stake</NavLink>
                            <NavLink to="/breeding">Breed</NavLink>
                            <NavLink to="/my-nfts">My NFTs</NavLink>
                        </div>

                        {/* Right Side */}
                        <div className="flex items-center space-x-4">
                            {/* Network Badge */}
                            {isConnected && (
                                <div className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium ${isCorrectNetwork
                                    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                    : 'bg-red-500/20 text-red-400 border border-red-500/30 cursor-pointer'
                                    }`}
                                    onClick={!isCorrectNetwork ? switchNetwork : undefined}
                                >
                                    <span className={`w-2 h-2 rounded-full ${isCorrectNetwork ? 'bg-green-400' : 'bg-red-400 animate-pulse'}`}></span>
                                    {isCorrectNetwork ? CURRENT_MASSA_NETWORK.name : 'Wrong Network'}
                                </div>
                            )}

                            {/* Wallet Button */}
                            {isConnected ? (
                                <div className="flex items-center gap-3">
                                    <Link
                                        to="/profile"
                                        className="hidden md:block text-slate-300 hover:text-white transition-all hover:scale-105"
                                    >
                                        Profile
                                    </Link>
                                    <button
                                        onClick={disconnectWallet}
                                        className="flex items-center gap-2 px-4 py-2 glass rounded-xl hover:glass-strong transition-all font-mono text-sm border border-primary-500/30 hover:border-primary-500 hover:scale-105"
                                    >
                                        <WalletIcon type={walletType} />
                                        {truncateAddress(account)}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={handleOpenWalletModal}
                                    disabled={isConnecting}
                                    className="px-6 py-2.5 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 rounded-xl font-semibold transition-all disabled:opacity-50 hover:scale-105 hover:shadow-lg hover:shadow-primary-500/50"
                                >
                                    {isConnecting ? (
                                        <span className="flex items-center gap-2">
                                            <span className="animate-spin">⟳</span>
                                            Connecting...
                                        </span>
                                    ) : (
                                        '🔗 Connect Wallet'
                                    )}
                                </button>
                            )}

                            {/* Mobile Menu Button */}
                            <button
                                onClick={() => setShowMobileMenu(!showMobileMenu)}
                                className="md:hidden p-2 text-slate-300 hover:text-white"
                            >
                                {showMobileMenu ? '✕' : '☰'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Menu */}
                <AnimatePresence>
                    {showMobileMenu && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="md:hidden border-t border-slate-700/50"
                        >
                            <div className="px-4 py-4 space-y-3">
                                <MobileNavLink to="/explore" onClick={() => setShowMobileMenu(false)}>Explore</MobileNavLink>
                                <MobileNavLink to="/mint" onClick={() => setShowMobileMenu(false)}>Mint</MobileNavLink>
                                <MobileNavLink to="/staking" onClick={() => setShowMobileMenu(false)}>Stake</MobileNavLink>
                                <MobileNavLink to="/breeding" onClick={() => setShowMobileMenu(false)}>Breed</MobileNavLink>
                                <MobileNavLink to="/my-nfts" onClick={() => setShowMobileMenu(false)}>My NFTs</MobileNavLink>
                                <MobileNavLink to="/profile" onClick={() => setShowMobileMenu(false)}>Profile</MobileNavLink>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </nav>

            {/* Wallet Selection Modal */}
            <AnimatePresence>
                {showWalletModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                        onClick={() => setShowWalletModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="glass-strong rounded-2xl border border-slate-700/50 p-6 max-w-md w-full"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold">Connect Wallet</h2>
                                <button
                                    onClick={() => setShowWalletModal(false)}
                                    className="text-slate-400 hover:text-white text-2xl"
                                >
                                    ✕
                                </button>
                            </div>

                            <p className="text-slate-400 mb-6">
                                Connect your wallet to interact with EvoNFT on Massa Network
                            </p>

                            <div className="space-y-3">
                                {/* Bearby Wallet */}
                                <WalletOption
                                    name="Bearby Wallet"
                                    icon="🐻"
                                    description="Massa native wallet"
                                    available={wallets.bearby}
                                    recommended={true}
                                    onClick={() => handleConnect('bearby')}
                                    installUrl="https://bearby.io"
                                />

                                {/* MetaMask (EVM Mode) */}
                                <WalletOption
                                    name="MetaMask"
                                    icon="🦊"
                                    description="EVM compatible mode"
                                    available={wallets.metamask}
                                    onClick={() => handleConnect('metamask')}
                                    installUrl="https://metamask.io"
                                />
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-700/50">
                                <p className="text-xs text-slate-500 text-center">
                                    By connecting, you agree to our Terms of Service
                                </p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

// Nav Link Component
function NavLink({ to, children }) {
    return (
        <Link
            to={to}
            className="text-slate-300 hover:text-white transition-all hover:scale-105 relative group"
        >
            {children}
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary-500 to-secondary-500 group-hover:w-full transition-all duration-300"></span>
        </Link>
    );
}

// Mobile Nav Link
function MobileNavLink({ to, children, onClick }) {
    return (
        <Link
            to={to}
            onClick={onClick}
            className="block px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all"
        >
            {children}
        </Link>
    );
}

// Wallet Icon
function WalletIcon({ type }) {
    switch (type) {
        case 'bearby':
            return <span>🐻</span>;
        case 'metamask':
            return <span>🦊</span>;
        default:
            return <span>💳</span>;
    }
}

// Wallet Option Component
function WalletOption({ name, icon, description, available, recommended, onClick, installUrl }) {
    if (!available) {
        return (
            <a
                href={installUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-all opacity-60"
            >
                <span className="text-3xl">{icon}</span>
                <div className="flex-1">
                    <div className="font-semibold flex items-center gap-2">
                        {name}
                        <span className="text-xs px-2 py-0.5 bg-slate-700 rounded">Not Installed</span>
                    </div>
                    <div className="text-sm text-slate-400">{description}</div>
                </div>
                <span className="text-slate-400">→</span>
            </a>
        );
    }

    return (
        <button
            onClick={onClick}
            className="w-full flex items-center gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-primary-500/50 hover:bg-slate-800 transition-all text-left"
        >
            <span className="text-3xl">{icon}</span>
            <div className="flex-1">
                <div className="font-semibold flex items-center gap-2">
                    {name}
                    {recommended && (
                        <span className="text-xs px-2 py-0.5 bg-primary-500/20 text-primary-400 rounded">Recommended</span>
                    )}
                </div>
                <div className="text-sm text-slate-400">{description}</div>
            </div>
            <span className="text-primary-400">→</span>
        </button>
    );
}
