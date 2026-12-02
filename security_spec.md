# Security Specification — Founder Dampingcare Space

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections must carry `ownerUid == request.auth.uid`.
2. Users must be authenticated (`request.auth != null`) and have a verified email (`request.auth.token.email_verified == true`).
3. Every subcollection write validates the parent `/users/{userId}` document via `get()` (Master Gate) to confirm `ownerUid == request.auth.uid`.
4. All IDs (`userId`, `recordId`, `regionId`, etc.) must match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
5. `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on update.
6. Every string has an explicit `.size()` bound; arrays (`tasks`) have explicit `.size() <= 100` bounds.
7. List queries are restricted by `resource.data.ownerUid == request.auth.uid` without `get()` lookups inside `allow list`.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1/transactions/t1` -> DENIED.
2. Spoofed `ownerUid` (`ownerUid: "victim_uid"`) on create -> DENIED.
3. Unverified email (`email_verified: false`) attempting write -> DENIED.
4. Cross-user `get` on `/users/other_uid/workspaceItems/w1` -> DENIED.
5. Shadow field injection (`isAdmin: true` or `extraField: "x"`) on create -> DENIED by `hasOnly()`.
6. Shadow key modification during `update` (`affectedKeys().hasOnly(...)` bypass) -> DENIED.
7. Oversized ID (`"a".repeat(200)`) or invalid characters (`"../bad"`) -> DENIED by `isValidId()`.
8. Client-forged `createdAt` timestamp not equal to `request.time` -> DENIED.
9. Mutating immutable `ownerUid` or `createdAt` during update -> DENIED.
10. Unbounded string payload (100KB summary) -> DENIED by `.size()` checks.
11. Unbounded `tasks` array (> 100 items) on ProjectItem -> DENIED.
12. Blanket `list` without matching `ownerUid` -> DENIED.
