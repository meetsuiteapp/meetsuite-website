/** Minimal Razorpay Checkout loader — account billing page only. */

export type RazorpayCheckoutSuccess = {
    razorpay_payment_id: string;
    razorpay_signature: string;
    razorpay_order_id?: string;
    razorpay_subscription_id?: string;
};

type RazorpayCheckoutOptions = {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id?: string;
    subscription_id?: string;
    prefill?: { name?: string; email?: string };
    handler: (response: RazorpayCheckoutSuccess) => void;
    modal?: { ondismiss?: () => void };
};

type RazorpayInstance = { open: () => void; on: (event: string, cb: () => void) => void };

declare global {
    interface Window {
        Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
    }
}

const CHECKOUT_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Razorpay Checkout is only available in the browser.'));
    }
    if (window.Razorpay) return Promise.resolve();
    if (!scriptPromise) {
        scriptPromise = new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${CHECKOUT_SCRIPT}"]`);
            if (existing) {
                existing.addEventListener('load', () => resolve());
                existing.addEventListener('error', () => reject(new Error('Could not load Razorpay Checkout.')));
                return;
            }
            const script = document.createElement('script');
            script.src = CHECKOUT_SCRIPT;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Could not load Razorpay Checkout.'));
            document.body.appendChild(script);
        });
    }
    return scriptPromise;
}

export function openRazorpayCheckout(options: RazorpayCheckoutOptions): void {
    if (!window.Razorpay) {
        throw new Error('Razorpay Checkout is not loaded.');
    }
    const instance = new window.Razorpay(options);
    instance.open();
}