# Security Specification — Willowbrook Atelier Reborn Doll Store

## 1. Data Invariants
1. **Product Catalog Integrity**: Only verified admins (`isAdmin()`) may create, update, duplicate, or delete documents in `/products/{productId}`. Public storefronts may read `/products` without exposing any user PII.
2. **User Profile & Role Protection**: A user may only create `/users/{userId}` with `uid == request.auth.uid`, `role == 'customer'`, `ordersCount == 0`, and `totalSpent == 0`. Non-admin users can never elevate `role`, modify `uid`, or alter `createdAt`.
3. **PII Isolation**: `/users/{userId}` contains email, phone, and shippingAddress. `get` is strictly restricted to `request.auth.uid == userId || isAdmin()`. `list` is restricted to `resource.data.uid == request.auth.uid || isAdmin()`.
4. **Order Integrity & Terminal State Locking**: Users can only create orders with `userId == request.auth.uid` and `status == 'Pending Review'`. Users cannot edit `totalAmount`, `status` (other than cancelling while `Pending Review`), `trackingNumber`, or `adminNotes`. Once an order reaches `'Delivered'` or `'Cancelled'`, non-admins are locked out of updates.
5. **Server Timestamps & Strict Keys**: Every write validates `createdAt == request.time` on create, `createdAt == existing().createdAt` and `updatedAt == request.time` on update, and enforces `hasAll` + `hasOnly` to reject ghost fields.
6. **Auth Configuration Lock**: `/settings/auth` may be read to determine whether Google Sign-In is active, and only verified admins (`isAdmin()`) may create or update it.
7. **Contact Settings Integrity**: `/settings/contact` may be read publicly for storefront Contact Us display, and only verified admins (`isAdmin()`) may create or update it.
8. **Reviews Integrity & Visibility Gate**: Only `'published'` reviews in `/reviews/{reviewId}` are readable by public visitors; verified customers may only create `'customer'` reviews matching their `request.auth.uid` with rating 1–5; only verified admins may generate `'admin-generated'` reviews, edit, hide, or delete reviews.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Mutation**: Anonymous write to `/products/doll-1` -> `PERMISSION_DENIED`.
2. **Customer Self-Admin Escalation**: Authenticated customer creates `/users/{uid}` with `role: "admin"` -> `PERMISSION_DENIED`.
3. **Profile Role Tampering**: Authenticated customer updates `/users/{uid}` changing `role` from `"customer"` to `"admin"` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection on Order**: Authenticated user creates `/orders/ord-1` with extra `isPaid: true` shadow field -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Order**: User A creates `/orders/ord-2` with `userId: "userB"` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Order Create**: User creates `/orders/ord-3` with `status: "Shipped"` -> `PERMISSION_DENIED`.
7. **PII Cross-User Read**: User A attempts `get` on `/users/userB` -> `PERMISSION_DENIED`.
8. **Blanket Order List Scraping**: User A attempts `list` on `/orders` without filtering to `userId == request.auth.uid` -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Creating `/products/!invalid$id` or 200-char ID -> `PERMISSION_DENIED`.
10. **Array Exhaustion on Product Images**: Admin attempts to write 25 items in `images` array (limit 10) -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `/orders/ord-4` with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Terminal State Tampering**: Customer attempts to update an order whose `status` is `'Delivered'` -> `PERMISSION_DENIED`.
13. **Non-Admin Contact Settings Tampering**: Customer attempts write to `/settings/contact` -> `PERMISSION_DENIED`.
14. **Review Identity Spoofing / Rating Out-of-Bounds**: Customer creates `/reviews/rev-1` with `rating: 99` or `createdBy: "someoneElse"` -> `PERMISSION_DENIED`.
