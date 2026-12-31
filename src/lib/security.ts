/**
 * Client-side security, validation, resilience, and redacted logging utilities.
 * Server-side authorization and schema enforcement live in firestore.rules.
 */

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const SENSITIVE_LOG_KEYS = new Set([
  'email',
  'customeremail',
  'phone',
  'customerphone',
  'shippingaddress',
  'addresses',
  'token',
  'idtoken',
  'accesstoken',
  'authorization',
  'password',
  'secret',
  'apikey',
  'razorpaykeyid',
  'phonepemerchantid',
  'providerinfo',
  'userid',
  'uid',
]);

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\./,
  /^\[?::1\]?$/,
];

export function isPrivateHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  return PRIVATE_HOST_PATTERNS.some((re) => re.test(host));
}

/**
 * Allows only explicit http:/https: external URLs.
 * Rejects javascript:, data:, vbscript:, file:, and malformed URLs.
 */
export function sanitizeExternalUrl(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  // Reject dangerous schemes immediately before attempting https:// prefixing
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (isPrivateHost(parsed.hostname)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Validates image src attributes: permits https:, http:, blob:, safe relative app paths,
 * and strictly raster data:image/*;base64 URIs (blocks SVG/HTML data URLs).
 */
export function sanitizeImageUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('./') || trimmed.startsWith('/assets/')) {
    if (trimmed.includes('..')) return undefined;
    return trimmed;
  }

  if (/^data:/i.test(trimmed)) {
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)
      ? trimmed
      : undefined;
  }

  if (/^blob:/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'blob:' ? trimmed : undefined;
    } catch {
      return undefined;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    if (isPrivateHost(parsed.hostname)) return undefined;
    return parsed.href;
  } catch {
    return undefined;
  }
}

export function validateImageUploadFile(file: File): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return { ok: false, error: 'Only JPG, PNG, WebP, and GIF images are allowed.' };
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return { ok: false, error: 'Unsupported file extension. Please upload JPG, PNG, WebP, or GIF.' };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: 'Image must be smaller than 5 MB.' };
  }
  return { ok: true };
}

/**
 * Verifies real raster image magic bytes to block disguised non-image uploads.
 */
export async function verifyImageMagicBytes(file: File): Promise<boolean> {
  try {
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (header.length < 4) return false;

    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return true;
    // PNG: 89 50 4E 47
    if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
      return true;
    }
    // GIF: 47 49 46 38
    if (header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x38) {
      return true;
    }
    // WebP: RIFF....WEBP
    if (
      header.length >= 12 &&
      header[0] === 0x52 &&
      header[1] === 0x49 &&
      header[2] === 0x46 &&
      header[3] === 0x46 &&
      header[8] === 0x57 &&
      header[9] === 0x45 &&
      header[10] === 0x42 &&
      header[11] === 0x50
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.length <= 180 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidPostalCode(pin: string): boolean {
  const trimmed = pin.trim();
  return /^[a-zA-Z0-9\s-]{4,12}$/.test(trimmed);
}

export function generateIdempotencyKey(prefix = 'ord'): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'ord';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${safePrefix}-${crypto.randomUUID()}`;
  }
  const rand = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(rand);
  }
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${safePrefix}-${Date.now()}-${hex || Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Wraps any promise with a hard timeout to prevent hung UI/requests.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs = 10000,
  label = 'Request'
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${label} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Lightweight client-side circuit breaker for external gateways (e.g., Razorpay script).
 */
export interface CircuitBreaker {
  canAttempt: () => boolean;
  recordSuccess: () => void;
  recordFailure: () => void;
  getState: () => 'closed' | 'open' | 'half-open';
}

export function createCircuitBreaker(
  failureThreshold = 3,
  cooldownMs = 30000
): CircuitBreaker {
  let failures = 0;
  let openedAt: number | null = null;

  const getState = (): 'closed' | 'open' | 'half-open' => {
    if (openedAt === null) return 'closed';
    if (Date.now() - openedAt >= cooldownMs) return 'half-open';
    return 'open';
  };

  return {
    getState,
    canAttempt: () => getState() !== 'open',
    recordSuccess: () => {
      failures = 0;
      openedAt = null;
    },
    recordFailure: () => {
      failures += 1;
      if (failures >= failureThreshold) {
        openedAt = Date.now();
      }
    },
  };
}

/**
 * Lightweight per-action client throttle to reduce accidental double-submits/spam.
 */
const lastActionTimestamps = new Map<string, number>();

export function allowThrottledAction(actionKey: string, minIntervalMs = 2000): boolean {
  const now = Date.now();
  const prev = lastActionTimestamps.get(actionKey) ?? 0;
  if (now - prev < minIntervalMs) {
    return false;
  }
  lastActionTimestamps.set(actionKey, now);
  return true;
}

/**
 * Recursively redacts PII, tokens, and secrets before logging.
 */
export function redactLogData(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[Truncated]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
      .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[redacted-phone]');
  }
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((item) => redactLogData(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_LOG_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactLogData(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export const logger = {
  info(event: string, meta?: Record<string, unknown>) {
    if (import.meta.env?.DEV) {
      console.info(
        JSON.stringify({ level: 'info', event, ts: new Date().toISOString(), meta: redactLogData(meta) })
      );
    }
  },
  warn(event: string, meta?: Record<string, unknown>) {
    console.warn(
      JSON.stringify({ level: 'warn', event, ts: new Date().toISOString(), meta: redactLogData(meta) })
    );
  },
  error(event: string, meta?: Record<string, unknown>) {
    console.error(
      JSON.stringify({ level: 'error', event, ts: new Date().toISOString(), meta: redactLogData(meta) })
    );
  },
};
