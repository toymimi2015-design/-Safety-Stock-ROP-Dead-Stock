# Security Specification — Chimma & Mantra Inventory Alert System

## 1. Data Invariants
1. Every document under `/users/{userId}/inventoryItems/{itemId}` belongs exclusively to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. `ownerId` MUST strictly equal `request.auth.uid` on create and remain immutable on update.
3. `createdAt` and `updatedAt` MUST match `request.time` on create; `createdAt` is immutable and `updatedAt` MUST match `request.time` on update.
4. No shadow/extra fields are allowed beyond the exact 27-field `InventoryItem` schema.
5. `source` is strictly limited to `Chimma` or `Mantra`; `status` is strictly limited to the 6 defined alert statuses.
6. All string fields enforce `maxLength` bounds; all numeric fields enforce non-negative bounds (`>= 0`).
7. Path variables `userId` and `itemId` must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`) on single-document operations (`get`, `create`, `update`, `delete`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: No `request.auth` accessing `/users/u1/inventoryItems/item1`.
2. **Cross-user access**: User `u2` reading or writing `/users/u1/inventoryItems/item1`.
3. **Unverified email write**: `request.auth.token.email_verified == false` attempting `create` or `update`.
4. **Identity spoofing**: `ownerId: "victim_uid"` while signed in as `attacker_uid`.
5. **Shadow field injection on create**: Adding `{ "isAdmin": true }` or `{ "extra": "junk" }`.
6. **Shadow field injection on update**: Updating `{ "actual_stock": 10, "isVerified": true }`.
7. **Invalid document ID**: `itemId` containing spaces, slashes, or length > 128 chars.
8. **String overflow (Denial of Wallet)**: `name` with 500+ characters (limit 300).
9. **Invalid source enum**: `source: "OtherBrand"`.
10. **Invalid status enum**: `status: "HACKED"`.
11. **Fake client timestamp**: `createdAt` or `updatedAt` != `request.time`.
12. **Immortal field mutation**: Updating `createdAt` or `ownerId` on an existing document.
