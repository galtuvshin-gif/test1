# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. Every document across `/staffDirectory/{uid}`, `/staffPrivate/{uid}`, `/accessAcceptances/{logId}`, `/activityNotifications/{eventId}`, and `/chatMessages/{messageId}` requires an authenticated user with `request.auth.token.email_verified == true`.
2. Users may only create or update their own `/staffDirectory/{uid}` and `/staffPrivate/{uid}` documents (`uid == request.auth.uid`), unless the caller is the verified bootstrapped administrator (`galtuvshin@gmail.com` with `email_verified == true`).
3. Self-registration (`create` by a non-admin user) MUST strictly enforce `role == 'staff'` and `canViewInventory` false/absent; non-admin self-updates CANNOT alter `role` or `canViewInventory`.
4. All PII (`email`, `phone`) is isolated inside `/staffPrivate/{uid}` and `/accessAcceptances/{logId}`, validated with email regex (`isValidEmail`), and readable (`get` and `list`) ONLY by the owning user (`uid == request.auth.uid`) or the verified bootstrapped administrator.
5. Every `/accessAcceptances/{logId}` record requires an existing (or atomically batch-created via `existsAfter`) `/staffDirectory/{request.auth.uid}` profile, exact matching profile attributes (`fullName`, `department`, `unitType`, `position`), `agreedTerms == true`, exact server timestamp `acceptedAt == request.time`, and is immutable once created (`update: if false`).
6. Every `/activityNotifications/{eventId}` record requires an existing/batch-created `/staffDirectory/{uid}` profile, locks `actorName` to the verified profile for non-admins, and restricts `module == 'Тооллого'` writes to users with verified inventory permission (`admin`, `accountant`, `storekeeper`, or `canViewInventory == true`).
7. Every `/chatMessages/{messageId}` record contains no PII, is readable (`list`) by verified signed-in employees, requires a registered `/staffDirectory/{uid}` profile (or verified bootstrapped admin) for `get`/`create`, locks `senderRole`, `senderName`, and `senderDepartment` to the author's verified `/staffDirectory/{uid}` record on non-admin `create`, enforces `status == 'open'` on creation, restricts `update` strictly to Admin `status` transitions (`open`/`resolved`), and restricts `delete` to the author or Admin.
8. Every timestamp (`createdAt`, `updatedAt`, `acceptedAt`) must match `request.time` on creation/mutation, and `createdAt`, `uid`, `senderUid`, and `actorUid` remain immutable.

## 2. Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: `{ uid: "u1" }` sent with `request.auth == null` -> DENIED (Master Auth Gate).
2. **Unverified email spoofing admin**: `request.auth.token = { email: "galtuvshin@gmail.com", email_verified: false }` -> DENIED (`email_verified == true` check).
3. **Self-assigned role escalation**: User `u1` creates `/staffDirectory/u1` with `{ ..., role: "accountant", canViewInventory: true }` -> DENIED (`role == 'staff'` and `!canViewInventory` enforced for non-admins).
4. **Role/permission escalation via update**: User `u1` updates `/staffDirectory/u1` changing `role` or `canViewInventory` -> DENIED (`affectedKeys().hasOnly(...)` excludes both).
5. **Shadow / Ghost field injection**: User `u1` creates/updates any document with an extra field `{ ..., isApproved: true }` -> DENIED (`keys().hasOnly(...)`).
6. **Cross-user profile overwrite**: User `u1` writes `/staffDirectory/u2` or sets `uid: "u2"` -> DENIED (`uid == request.auth.uid` mismatch).
7. **PII blanket list / cross-user get**: Non-admin user `u1` queries `/staffPrivate` or `/accessAcceptances` without `where('uid', '==', 'u1')` -> DENIED (`existing().uid == request.auth.uid`).
8. **Invalid / oversized ID poisoning**: User sends 200-char or invalid-char document ID `"bad/id$!"` -> DENIED (`isValidId()`).
9. **String length exhaustion (Denial of Wallet)**: User sends `text` of 5,000 characters to `/chatMessages` -> DENIED (`text.size() <= 1000`).
10. **Chat role/author spoofing**: User `u1` (`role: 'staff'`) sends `/chatMessages` with `senderRole: 'admin'` or `status: 'resolved'` -> DENIED (`senderRole == staffDoc(uid).role` and `status == 'open'`).
11. **Unauthorized inventory audit injection**: Standard staff user creates `/activityNotifications` with `module: 'Тооллого'` -> DENIED (`canAccessInventory(uid)` check).
12. **Client-forged timestamp / audit tampering**: Any write with forged `createdAt`/`acceptedAt`, or non-admin `update` on `/accessAcceptances`, `/activityNotifications`, or `/chatMessages` -> DENIED (`== request.time`, `update: if false`, `isBootstrappedAdmin()`).
