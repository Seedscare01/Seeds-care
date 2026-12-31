# Security Specification & Threat Model — Vana & Vessel Storefront

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every path not explicitly matched under `/databases/{database}/documents` is denied read and write access.
2. **Privilege Isolation**: Admin privileges are verified strictly via `/admins/{uid}` existence or the verified bootstrap admin email (`rk6349720@gmail.com` with `email_verified == true`). Customer documents contain zero role/privilege fields.
3. **PII Isolation**: Customer documents (`/customers/{customerId}`) containing email, phone, and physical addresses are readable only by the owning user (`request.auth.uid == customerId`) or verified admins. Blanket `isSignedIn()` reads and unowned `list` queries are forbidden.
4. **Order Ownership & Terminal State Locking**: Orders can only be created by verified users with `userId == request.auth.uid` and initial `status == 'confirmed'`. Customers may only cancel an order while it is still `'confirmed'`; once packed, shipped, delivered, or cancelled, only admins may modify order state.
5. **Relational & Inventory Integrity**: Reviews require an existing parent `/products/{productId}` document (`exists()`). Non-admin stock updates during checkout can only decrement `stockCount` (>= 0) on `/inventory/{productId}` without mutating SKU, reorderThreshold, or warehouseLocation.
6. **Strict Schema & Timestamp Enforcement**: Every `create` and `update` validates exact required and allowed keys (`hasAll` + `hasOnly`), string bounds, list bounds, regex IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Customer Profile**: `POST /customers/{uid}` adding `{ ..., isAdmin: true }`. Blocked by `data.keys().hasOnly(...)`.
2. **Cross-Tenant PII Read**: Authenticated User B reads `GET /customers/{userA_uid}`. Blocked by `isOwner(customerId) || isAdmin()`.
3. **Unauthenticated Order Creation**: Anonymous user submits `POST /orders/{id}`. Blocked by `isVerifiedUser()`.
4. **Order Identity Spoofing**: User A creates order with `userId: "userB"`. Blocked by `incoming().userId == request.auth.uid`.
5. **Order State Shortcutting**: User A updates own order directly from `'confirmed'` to `'delivered'`. Blocked by action-based update rule limiting customer transition to `'cancelled'` from `'confirmed'`.
6. **Terminal Order Reversal**: User A tries to mutate an order already marked `'delivered'`. Blocked by terminal state check (`existing().status == 'confirmed'`).
7. **Orphaned Review Injection**: User creates review with non-existent `productId: "ghost_123"`. Blocked by `exists(/databases/$(database)/documents/products/$(incoming().productId))`.
8. **Client-Side Timestamp Forgery**: User submits order or review with `createdAt` set to a past timestamp instead of `request.time`. Blocked by `incoming().createdAt == request.time`.
9. **ID Poisoning / Resource Exhaustion**: User attempts `POST /orders/<2000-char-junk-id>`. Blocked by `isValidId(orderId)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).
10. **Non-Admin Product Price Tampering**: Customer attempts `PATCH /products/{id}` setting `price: 1`. Blocked by `isAdmin()` gate on products.
11. **Inventory Stock Inflation**: Customer attempts `PATCH /inventory/{id}` increasing `stockCount` from 5 to 999. Blocked by `incoming().stockCount <= existing().stockCount`.
12. **Blanket Order List Scraping**: Customer A runs `collection('orders')` without `where('userId', '==', uid)`. Blocked by `allow list: if isAdmin() || (isSignedIn() && resource.data.userId == request.auth.uid)`.
