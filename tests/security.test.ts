import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  allowThrottledAction,
  createCircuitBreaker,
  generateIdempotencyKey,
  isPrivateHost,
  isValidEmail,
  isValidPhone,
  isValidPostalCode,
  redactLogData,
  sanitizeExternalUrl,
  sanitizeImageUrl,
  validateImageUploadFile,
  verifyImageMagicBytes,
  withTimeout,
} from '../src/lib/security.ts';

describe('URL sanitization and private host blocking', () => {
  it('allows safe https external URLs and normalizes bare domains', () => {
    assert.equal(sanitizeExternalUrl('https://seedscare.in/shop'), 'https://seedscare.in/shop');
    assert.equal(sanitizeExternalUrl('instagram.com/seedscare'), 'https://instagram.com/seedscare');
  });

  it('blocks dangerous schemes and loopback/private hosts', () => {
    assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
    assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
    assert.equal(sanitizeExternalUrl('vbscript:msgbox(1)'), null);
    assert.equal(sanitizeExternalUrl('file:///etc/passwd'), null);
    assert.equal(sanitizeExternalUrl('http://127.0.0.1:8080/admin'), null);
    assert.equal(sanitizeExternalUrl('http://localhost/internal'), null);
    assert.equal(sanitizeExternalUrl('http://169.254.169.254/latest/meta-data/'), null);
    assert.equal(isPrivateHost('192.168.1.10'), true);
    assert.equal(isPrivateHost('10.0.0.5'), true);
    assert.equal(isPrivateHost('172.16.0.1'), true);
    assert.equal(isPrivateHost('cdn.seedscare.in'), false);
  });

  it('sanitizes image URLs and blocks SVG/HTML data URLs and traversal', () => {
    assert.equal(sanitizeImageUrl('/src/assets/images/monstera.jpg'), '/src/assets/images/monstera.jpg');
    assert.equal(sanitizeImageUrl('/assets/../secret.png'), undefined);
    assert.equal(sanitizeImageUrl('data:image/svg+xml;base64,PHN2Zz4='), undefined);
    assert.equal(sanitizeImageUrl('data:text/html;base64,PHNjcmlwdD4='), undefined);
    assert.equal(sanitizeImageUrl('data:image/png;base64,iVBORw0KGgo='), 'data:image/png;base64,iVBORw0KGgo=');
    assert.equal(sanitizeImageUrl('http://127.0.0.1/image.png'), undefined);
  });
});

describe('File upload validation and magic bytes verification', () => {
  it('accepts valid raster image files and rejects invalid types/extensions/sizes', () => {
    const valid = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'plant.png', {
      type: 'image/png',
    });
    assert.deepEqual(validateImageUploadFile(valid), { ok: true });

    const svg = new File(['<svg></svg>'], 'evil.svg', { type: 'image/svg+xml' });
    assert.equal(validateImageUploadFile(svg).ok, false);

    const mismatched = new File(['not-an-image'], 'shell.php', { type: 'image/jpeg' });
    assert.equal(validateImageUploadFile(mismatched).ok, false);

    const empty = new File([], 'empty.jpg', { type: 'image/jpeg' });
    assert.equal(validateImageUploadFile(empty).ok, false);
  });

  it('verifies PNG/JPEG/GIF/WebP magic bytes and blocks disguised payloads', async () => {
    const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])], 'ok.png', {
      type: 'image/png',
    });
    assert.equal(await verifyImageMagicBytes(png), true);

    const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'ok.jpg', {
      type: 'image/jpeg',
    });
    assert.equal(await verifyImageMagicBytes(jpeg), true);

    const disguised = new File(['<html><script>alert(1)</script></html>'], 'fake.png', {
      type: 'image/png',
    });
    assert.equal(await verifyImageMagicBytes(disguised), false);
  });
});

describe('Input validators', () => {
  it('validates email, phone, and postal code formats', () => {
    assert.equal(isValidEmail('buyer@example.com'), true);
    assert.equal(isValidEmail('invalid-email'), false);
    assert.equal(isValidPhone('+91 98765 43210'), true);
    assert.equal(isValidPhone('123'), false);
    assert.equal(isValidPostalCode('560001'), true);
    assert.equal(isValidPostalCode('12'), false);
  });
});

describe('Resilience, idempotency, throttling, and log redaction', () => {
  it('generates unique idempotency keys with safe prefixes', () => {
    const k1 = generateIdempotencyKey('ord');
    const k2 = generateIdempotencyKey('ord');
    assert.match(k1, /^ord-/);
    assert.notEqual(k1, k2);
  });

  it('enforces timeouts via withTimeout', async () => {
    const fast = await withTimeout(Promise.resolve('ok'), 200, 'Fast');
    assert.equal(fast, 'ok');
    await assert.rejects(
      withTimeout(new Promise(() => {}), 30, 'SlowOp'),
      /SlowOp timed out after 30ms/
    );
  });

  it('transitions circuit breaker closed -> open -> closed after success', () => {
    const breaker = createCircuitBreaker(2, 50);
    assert.equal(breaker.getState(), 'closed');
    assert.equal(breaker.canAttempt(), true);
    breaker.recordFailure();
    assert.equal(breaker.getState(), 'closed');
    breaker.recordFailure();
    assert.equal(breaker.getState(), 'open');
    assert.equal(breaker.canAttempt(), false);
    breaker.recordSuccess();
    assert.equal(breaker.getState(), 'closed');
    assert.equal(breaker.canAttempt(), true);
  });

  it('throttles rapid repeated actions', () => {
    const key = `test-throttle-${Date.now()}`;
    assert.equal(allowThrottledAction(key, 5000), true);
    assert.equal(allowThrottledAction(key, 5000), false);
  });

  it('redacts sensitive fields, emails, and Indian phone numbers in logs', () => {
    const redacted = redactLogData({
      userId: 'abc123',
      customerEmail: 'person@example.com',
      phone: '+91 9876543210',
      note: 'Contact person@example.com or 9876543210',
      nested: { token: 'secret-jwt', safe: 'ok' },
    }) as Record<string, unknown>;

    assert.equal(redacted.userId, '[REDACTED]');
    assert.equal(redacted.customerEmail, '[REDACTED]');
    assert.equal(redacted.phone, '[REDACTED]');
    assert.equal(redacted.note, 'Contact [redacted-email] or [redacted-phone]');
    assert.deepEqual(redacted.nested, { token: '[REDACTED]', safe: 'ok' });
  });
});
