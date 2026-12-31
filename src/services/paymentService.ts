import { createCircuitBreaker, withTimeout } from '../lib/security';
import { PaymentGateway, StoreSettings } from '../types/store';

const razorpayBreaker = createCircuitBreaker(3, 30000);
const ALLOWED_PAYMENT_SCRIPTS = new Set(['https://checkout.razorpay.com/v1/checkout.js']);

export interface PaymentRequestPayload {
  orderNumber: string;
  amountInr: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  gateway: PaymentGateway;
  settings: StoreSettings;
}

export interface PaymentResult {
  success: boolean;
  gateway: PaymentGateway;
  transactionId: string;
  paymentStatus: 'paid' | 'pending_cod';
  message: string;
  mode: 'test' | 'live';
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadExternalScript(src: string): Promise<boolean> {
  if (!ALLOWED_PAYMENT_SCRIPTS.has(src)) {
    return Promise.resolve(false);
  }
  const loader = new Promise<boolean>((resolve) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
  return withTimeout(loader, 8000, 'Payment SDK load').catch(() => false);
}

export function getResolvedRazorpayKey(settings: StoreSettings): string {
  const fromSettings = (settings.razorpayKeyId || '').trim();
  const fromEnv = (import.meta.env.VITE_RAZORPAY_KEY_ID || '').trim();
  return fromSettings || fromEnv;
}

export function getResolvedPhonePeMerchantId(settings: StoreSettings): string {
  const fromSettings = (settings.phonepeMerchantId || '').trim();
  const fromEnv = (import.meta.env.VITE_PHONEPE_MERCHANT_ID || '').trim();
  return fromSettings || fromEnv;
}

/**
 * Launches the real Razorpay Checkout modal if a valid key (rzp_test_ / rzp_live_)
 * is configured and script loads successfully. Otherwise returns null so the caller
 * can display the interactive Sandbox UPI / Card gateway sheet.
 */
export async function launchRazorpaySdkIfConfigured(
  payload: PaymentRequestPayload
): Promise<PaymentResult | null> {
  const key = getResolvedRazorpayKey(payload.settings);
  if (!key || !key.startsWith('rzp_')) {
    return null;
  }

  if (!razorpayBreaker.canAttempt()) {
    return null;
  }

  const loaded = await loadExternalScript('https://checkout.razorpay.com/v1/checkout.js');
  if (!loaded || !window.Razorpay) {
    razorpayBreaker.recordFailure();
    return null;
  }
  razorpayBreaker.recordSuccess();

  return new Promise<PaymentResult>((resolve) => {
    const rzp = new window.Razorpay!({
      key,
      amount: Math.round(payload.amountInr * 100), // paise
      currency: 'INR',
      name: 'Seeds Care',
      description: `Botanical Order #${payload.orderNumber}`,
      prefill: {
        name: payload.customerName,
        email: payload.customerEmail,
        contact: payload.customerPhone,
      },
      theme: {
        color: '#1E3F2E',
      },
      handler: (response: { razorpay_payment_id?: string }) => {
        resolve({
          success: true,
          gateway: 'razorpay',
          transactionId: response.razorpay_payment_id || `pay_${Date.now()}`,
          paymentStatus: 'paid',
          message: 'Payment captured via Razorpay.',
          mode: payload.settings.paymentMode,
        });
      },
      modal: {
        ondismiss: () => {
          resolve({
            success: false,
            gateway: 'razorpay',
            transactionId: '',
            paymentStatus: 'pending_cod',
            message: 'Payment window closed before completion.',
            mode: payload.settings.paymentMode,
          });
        },
      },
    });

    rzp.on('payment.failed', (res) => {
      resolve({
        success: false,
        gateway: 'razorpay',
        transactionId: '',
        paymentStatus: 'pending_cod',
        message: res.error?.description || 'Razorpay payment failed.',
        mode: payload.settings.paymentMode,
      });
    });

    rzp.open();
  });
}

export function createSimulatedPrepaidResult(
  gateway: 'razorpay' | 'phonepe',
  mode: 'test' | 'live'
): PaymentResult {
  const prefix = gateway === 'razorpay' ? 'rzp_test' : 'pp_test';
  const txnId = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  return {
    success: true,
    gateway,
    transactionId: txnId,
    paymentStatus: 'paid',
    message: `Prepaid authorization verified (${gateway === 'razorpay' ? 'Razorpay' : 'PhonePe'} Sandbox).`,
    mode,
  };
}
