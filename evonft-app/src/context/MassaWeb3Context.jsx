/**
 * Massa Web3 Context
 * 
 * Web3 provider untuk Massa Network
 * Uses @hicaru/bearby.js for Bearby wallet integration
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { web3 } from '@hicaru/bearby.js';
import { CURRENT_MASSA_NETWORK, MASSA_CONTRACTS } from '../config/massa';

const MassaWeb3Context = createContext(null);

/**
 * Massa Web3 Provider Component
 */
export function MassaWeb3Provider({ children }) {
    const [account, setAccount] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [walletType, setWalletType] = useState(null);
    const [error, setError] = useState(null);
    const [networkName, setNetworkName] = useState(null);

    const [availableWallets, setAvailableWallets] = useState({
        bearby: false,
        metamask: false
    });

    // Check available wallets
    const checkAvailableWallets = useCallback(() => {
        const wallets = {
            bearby: web3.wallet.installed,
            metamask: typeof window !== 'undefined' && !!window.ethereum
        };
        setAvailableWallets(wallets);
        return wallets;
    }, []);

    // Check wallet status on mount
    useEffect(() => {
        const timer = setTimeout(() => {
            checkAvailableWallets();

            // Check if already connected
            if (web3.wallet.connected && web3.wallet.account?.base58) {
                setAccount(web3.wallet.account.base58);
                setIsConnected(true);
                setWalletType('bearby');
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [checkAvailableWallets]);

    // Subscribe to account changes
    useEffect(() => {
        if (!web3.wallet.installed) return;

        const accountObserver = web3.wallet.account.subscribe((base58) => {
            if (base58) {
                setAccount(base58);
                setIsConnected(true);
            } else {
                setAccount(null);
                setIsConnected(false);
            }
        });

        const networkObserver = web3.wallet.network.subscribe((name) => {
            setNetworkName(name);
        });

        return () => {
            accountObserver?.unsubscribe?.();
            networkObserver?.unsubscribe?.();
        };
    }, []);

    /**
     * Connect to Bearby Wallet
     */
    const connectBearby = async () => {
        if (!web3.wallet.installed) {
            throw new Error('Bearby wallet not installed. Get it from https://bearby.io');
        }

        try {
            const connected = await web3.wallet.connect();

            if (connected) {
                const address = web3.wallet.account.base58;
                setAccount(address);
                setWalletType('bearby');
                setIsConnected(true);
                console.log('✅ Connected to Bearby:', address);
                return address;
            }

            throw new Error('Connection rejected');
        } catch (err) {
            console.error('Bearby connection error:', err);
            throw err;
        }
    };

    /**
     * Connect to MetaMask (fallback)
     */
    const connectMetaMask = async () => {
        if (!window.ethereum) {
            throw new Error('MetaMask not installed');
        }

        try {
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });

            if (accounts.length > 0) {
                setAccount(accounts[0]);
                setWalletType('metamask');
                setIsConnected(true);
                console.log('✅ Connected to MetaMask:', accounts[0]);
                return accounts[0];
            }

            throw new Error('No accounts found');
        } catch (err) {
            console.error('MetaMask connection error:', err);
            throw err;
        }
    };

    /**
     * Main connect function
     */
    const connectWallet = useCallback(async (preferredWallet = 'auto') => {
        setIsConnecting(true);
        setError(null);

        try {
            const wallets = checkAvailableWallets();

            if (preferredWallet === 'auto') {
                if (wallets.bearby) {
                    return await connectBearby();
                } else if (wallets.metamask) {
                    return await connectMetaMask();
                } else {
                    throw new Error('No compatible wallet found. Install Bearby wallet.');
                }
            }

            switch (preferredWallet) {
                case 'bearby':
                    return await connectBearby();
                case 'metamask':
                    return await connectMetaMask();
                default:
                    throw new Error(`Unknown wallet type: ${preferredWallet}`);
            }
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setIsConnecting(false);
        }
    }, [checkAvailableWallets]);

    /**
     * Disconnect wallet
     */
    const disconnectWallet = useCallback(async () => {
        try {
            if (walletType === 'bearby' && web3.wallet.connected) {
                await web3.wallet.disconnect();
            }
        } catch (e) {
            console.warn('Disconnect error:', e);
        }

        setAccount(null);
        setIsConnected(false);
        setWalletType(null);
        setError(null);
        console.log('👋 Wallet disconnected');
    }, [walletType]);


    /**
     * Call smart contract function
     */
    const callContract = useCallback(async (targetAddress, functionName, parameters = [], coins = 0, maxGas = 200000000) => {
        if (walletType !== 'bearby') {
            throw new Error('Bearby wallet required for contract calls');
        }

        try {
            const txHash = await web3.contract.call({
                maxGas,
                coins: BigInt(coins),
                targetAddress,
                functionName,
                parameter: parameters
            });

            console.log('📝 Contract call tx:', txHash);
            return txHash;
        } catch (err) {
            console.error('Contract call error:', err);
            throw err;
        }
    }, [walletType]);

    /**
     * Read smart contract
     */
    const readContract = useCallback(async (targetAddress, targetFunction, parameter = []) => {
        try {
            const result = await web3.contract.readSmartContract({
                maxGas: 200000000,
                targetAddress,
                targetFunction,
                parameter
            });
            return result;
        } catch (err) {
            console.error('Contract read error:', err);
            throw err;
        }
    }, []);

    const value = {
        // State
        account,
        isConnected,
        isConnecting,
        walletType,
        error,
        networkName,
        availableWallets,
        isCorrectNetwork: true, // Bearby handles network

        // Actions
        connectWallet,
        disconnectWallet,
        checkAvailableWallets,
        callContract,
        readContract,

        // Bearby web3 instance
        web3,

        // Network info
        network: CURRENT_MASSA_NETWORK,
        contracts: MASSA_CONTRACTS,
    };

    return (
        <MassaWeb3Context.Provider value={value}>
            {children}
        </MassaWeb3Context.Provider>
    );
}

/**
 * Hook to use Massa Web3 context
 */
export function useMassaWeb3() {
    const context = useContext(MassaWeb3Context);
    if (!context) {
        throw new Error('useMassaWeb3 must be used within MassaWeb3Provider');
    }
    return context;
}

/**
 * Hook for backward compatibility
 */
export function useWeb3() {
    return useMassaWeb3();
}

export default MassaWeb3Provider;
