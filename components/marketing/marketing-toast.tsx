'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';

type ToastContextValue = {
    toast: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function MarketingToastProvider({ children }: { children: React.ReactNode }) {
    const [message, setMessage] = useState('');
    const [visible, setVisible] = useState(false);

    const toast = useCallback((next: string) => {
        setMessage(next);
        setVisible(true);
        window.setTimeout(() => setVisible(false), 2600);
    }, []);

    const value = useMemo(() => ({ toast }), [toast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className={`ts${visible ? ' v' : ''}`} role="status">
                {message}
            </div>
        </ToastContext.Provider>
    );
}

export function useMarketingToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useMarketingToast requires MarketingToastProvider');
    return ctx;
}