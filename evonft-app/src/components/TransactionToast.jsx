/**
 * Transaction Toast Component
 * Shows transaction status notifications
 */

import { useState, useEffect, createContext, useContext, useCallback } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((toast) => {
        const id = Date.now();
        setToasts(prev => [...prev, { ...toast, id }]);

        // Auto remove after duration (except pending)
        if (toast.status !== 'pending') {
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, toast.duration || 5000);
        }

        return id;
    }, []);

    const updateToast = useCallback((id, updates) => {
        setToasts(prev => prev.map(t =>
            t.id === id ? { ...t, ...updates } : t
        ));

        // Auto remove after update if not pending
        if (updates.status && updates.status !== 'pending') {
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, updates.duration || 5000);
        }
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ addToast, updateToast, removeToast }}>
            {children}
            <ToastContainer toasts={toasts} onRemove={removeToast} />
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return context;
}

function ToastContainer({ toasts, onRemove }) {
    if (toasts.length === 0) return null;

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 max-w-sm">
            {toasts.map(toast => (
                <Toast key={toast.id} toast={toast} onRemove={() => onRemove(toast.id)} />
            ))}
        </div>
    );
}

function Toast({ toast, onRemove }) {
    const statusConfig = {
        pending: {
            bg: 'bg-blue-500/90',
            icon: '⏳',
            iconClass: 'animate-pulse'
        },
        confirming: {
            bg: 'bg-yellow-500/90',
            icon: '⟳',
            iconClass: 'animate-spin'
        },
        success: {
            bg: 'bg-green-500/90',
            icon: '✅',
            iconClass: ''
        },
        error: {
            bg: 'bg-red-500/90',
            icon: '❌',
            iconClass: ''
        }
    };

    const config = statusConfig[toast.status] || statusConfig.pending;

    return (
        <div className={`${config.bg} backdrop-blur-sm rounded-xl p-4 shadow-lg border border-white/10 min-w-[300px]`}>
            <div className="flex items-start gap-3">
                <span className={`text-2xl ${config.iconClass}`}>{config.icon}</span>
                <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white">{toast.title}</div>
                    {toast.message && (
                        <div className="text-sm text-white/80 mt-1">{toast.message}</div>
                    )}
                    {toast.txHash && (
                        <a
                            href={`https://buildnet.massexplo.io/tx/${toast.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-white/60 hover:text-white mt-2 inline-block truncate max-w-full"
                        >
                            TX: {toast.txHash.slice(0, 20)}...
                        </a>
                    )}
                </div>
                {toast.status !== 'pending' && toast.status !== 'confirming' && (
                    <button
                        onClick={onRemove}
                        className="text-white/60 hover:text-white"
                    >
                        ✕
                    </button>
                )}
            </div>
        </div>
    );
}

/**
 * Hook for transaction with toast notifications
 */
export function useTransaction() {
    const { addToast, updateToast } = useToast();

    const executeTransaction = useCallback(async ({
        title,
        pendingMessage,
        successMessage,
        errorMessage,
        transaction, // async function that returns txHash
        onSuccess,
        onError
    }) => {
        // Show pending toast
        const toastId = addToast({
            status: 'pending',
            title: title || 'Transaction',
            message: pendingMessage || 'Waiting for wallet confirmation...'
        });

        try {
            // Execute transaction
            const txHash = await transaction();

            // Update to confirming
            updateToast(toastId, {
                status: 'confirming',
                title: title || 'Transaction',
                message: 'Confirming on blockchain...',
                txHash
            });

            // Wait a bit for confirmation (Massa is fast)
            await new Promise(resolve => setTimeout(resolve, 3000));

            // Update to success
            updateToast(toastId, {
                status: 'success',
                title: title || 'Transaction',
                message: successMessage || 'Transaction confirmed!',
                txHash,
                duration: 6000
            });

            if (onSuccess) {
                onSuccess(txHash);
            }

            return txHash;

        } catch (err) {
            console.error('Transaction error:', err);

            // Check if user rejected
            const isRejected = err.message?.includes('reject') ||
                err.message?.includes('denied') ||
                err.message?.includes('cancel');

            updateToast(toastId, {
                status: 'error',
                title: isRejected ? 'Transaction Cancelled' : 'Transaction Failed',
                message: isRejected
                    ? 'You rejected the transaction'
                    : (errorMessage || err.message || 'Unknown error'),
                duration: 5000
            });

            if (onError) {
                onError(err);
            }

            throw err;
        }
    }, [addToast, updateToast]);

    return { executeTransaction };
}

export default ToastProvider;
