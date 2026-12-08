# Security Summary

**Reviewed Files**: 9 (`firestore.rules`, `security_spec.md`, `firebase-blueprint.json`, `src/services/chatService.ts`, `src/services/accessRegistry.ts`, `src/components/AccessNoticeGate.tsx`, `src/components/NotificationCenter.tsx`, `src/utils/storageSessions.ts`, `src/App.tsx`)
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Chat Role & Author Spoofing | `firestore.rules` | 363–373 | Signed-in chat authors could supply arbitrary `senderRole`, `senderName`, or `senderDepartment` values on message creation, allowing impersonation of administrators or accountants. | High | Fixed | Enforced server-side `exists(...)` on `/staffDirectory/$(request.auth.uid)` and locked `senderRole`, `senderName`, and `senderDepartment` to match `staffDoc(request.auth.uid)`. |
| Unauthorized Inventory Audit Injection | `firestore.rules` | 335–346 | Standard staff users without inventory permissions could write audit entries tagged with `module: 'Тооллого'`. | Medium | Fixed | Added `canAccessInventory(request.auth.uid)` verification on `/activityNotifications` writes whenever `module == 'Тооллого'`, plus `actorName` verification against `staffDocAfter(uid).fullName` for non-admins. |
| Acceptance Log Identity Spoofing | `firestore.rules` | 306–320 | Users submitting an acceptance record could supply profile snapshot attributes (`fullName`, `department`, `unitType`, `position`) that differed from their verified `/staffDirectory` record. | Medium | Fixed | Bound `fullName`, `department`, `unitType`, and `position` on `/accessAcceptances/{logId}` writes to `staffDocAfter(request.auth.uid)` and verified `exists` or `existsAfter`. |
| Unbounded Chat `get` & Missing Email Format Check | `firestore.rules` | 47–52, 354–361 | `chatMessages` document reads did not require a registered staff profile, `list` queries lacked explicit status/channel/sender invariants, and email fields lacked regex validation. | Medium | Fixed | Added `isValidEmail(val)` on private contact and acceptance schemas, required a `/staffDirectory` profile for `chatMessages` `get`, and enforced explicit channel/status/sender field invariants in `list`. |
| Unbounded JSON Backup Import | `src/App.tsx` | 573–615 | Restoring a JSON backup accepted arbitrarily large files and unvalidated nested arrays, risking browser memory exhaustion or malformed state hydration. | Medium | Fixed | Added a 10 MB file size cap, a maximum of 50 sessions per import, session ID/name filtering, and array sanitization inside `hydrateReportData`. |
| Post-Acceptance Profile Hydration Race | `src/services/accessRegistry.ts` | 239–266 | Entering the home menu relied on an asynchronous follow-up fetch for the user's staff profile, leaving chat and RBAC checks briefly unhydrated right after gate acceptance. | Low | Fixed | Returned `{ log, profile, privateContact }` synchronously from `registerAndAcceptNotice` and hydrated `App` state immediately on acceptance. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Master Auth & Email Verification | `firestore.rules` | Every read and write requires `request.auth != null && request.auth.token.email_verified == true` under a global default-deny catch-all. |
| Role & Permission Escalation | `firestore.rules` | Self-registration is locked to `role == 'staff'` and `canViewInventory == false`; self-updates cannot modify `role`, `canViewInventory`, `uid`, or `createdAt`; only the verified bootstrapped admin (`galtuvshin@gmail.com`) may grant roles or inventory permissions. |
| PII Isolation | `firestore.rules` | Email and phone fields are isolated in `/staffPrivate` and `/accessAcceptances`, readable only by the owning user (`uid == request.auth.uid`) or the verified admin. |
| Immutable Audit Trails | `firestore.rules` | Both `/accessAcceptances` and `/activityNotifications` forbid client updates (`allow update: if false`), validate `request.time` timestamps, and enforce bounded strings and `keys().hasOnly(...)` allowlists. |
| Transitive Package Audit | `package.json` | Read-only dependency audit identified 6 high advisories strictly in transitive packages (`@grpc/grpc-js` unused Node transport inside `firebase`, and `image-size` inside `pptxgenjs` where `4.0.1` is current non-breaking release); neither poses an exploitable browser vector in the current bundle. |

---

## PoC Verification

### 1. Chat Role & Author Impersonation Attempt

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Role & Profile Binding on Chat Creation |
| Impact | High |
| Affected File | `firestore.rules:363-373` |
| Test Scenario | A signed-in user with `role: 'staff'` sends a `chatMessages` creation payload claiming `senderRole: 'admin'`, `senderName: 'Системийн Админ'`, and `status: 'resolved'`. |

#### How It Was Fixed
Added server-side lookups against `/staffDirectory/$(request.auth.uid)` inside the `create` rule for `/chatMessages/{messageId}` so every chat message must reflect the author's actual verified profile fields and start with `status == 'open'`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Signed-in user submits `setDoc` to `/chatMessages/msg_u1_123` with `senderRole: 'admin'`. | Request enters `/chatMessages/{messageId}` `allow create` rule (`firestore.rules:363`). |
| 2 | `isValidChatMessage(incoming())` validates schema allowlist and lengths; `incoming().status == 'open'` rejects `'resolved'` (`firestore.rules:368`). | Even if `'open'` is supplied, proceeds to identity check. |
| 3 | `incoming().senderRole == staffDoc(request.auth.uid).role` evaluates `'admin' == 'staff'` (`firestore.rules:371`). | **Rejected with `PERMISSION_DENIED`** |

#### Conclusion
**Fix Verified** - A user can no longer impersonate an administrator, accountant, or another employee when posting live chat messages.

---

### 2. Unauthorized Inventory Audit Log Injection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Feature-Level Permission Check on Audit Writes |
| Impact | Medium |
| Affected File | `firestore.rules:335-346` |
| Test Scenario | A standard `'staff'` user without inventory permission (`canViewInventory: false`) attempts to insert an `/activityNotifications` document with `module: 'Тооллого'` and a spoofed `actorName`. |

#### How It Was Fixed
Added `canAccessInventory(uid)` (`firestore.rules:62-66`) and `staffDocAfter(uid)` binding inside `/activityNotifications/{eventId}` `allow create` (`firestore.rules:345-346`), ensuring non-admins cannot forge actor names and non-inventory staff cannot write `'Тооллого'` activity events.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Staff user writes `/activityNotifications/evt_u1_999` with `{ actorUid: uid, actorName: "Fake Name", module: "Тооллого", ... }`. | Enters `allow create` at `firestore.rules:335`. |
| 2 | `(isBootstrappedAdmin() \|\| incoming().actorName == staffDocAfter(request.auth.uid).fullName)` compares spoofed name to verified `/staffDirectory` name (`firestore.rules:345`). | Fails if name differs; even with real name, proceeds to line 346. |
| 3 | `(incoming().module != 'Тооллого' \|\| canAccessInventory(request.auth.uid))` checks role in `['admin', 'accountant', 'storekeeper']` or `canViewInventory == true` (`firestore.rules:346`). | **Rejected with `PERMISSION_DENIED`** |

#### Conclusion
**Fix Verified** - Standard staff accounts cannot forge actor identities or inject `'Тооллого'` audit events into the notification feed.

---

### 3. Acceptance Log Profile Snapshot Spoofing

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unverified Snapshot Fields on Immutable Compliance Log |
| Impact | Medium |
| Affected File | `firestore.rules:306-320` |
| Test Scenario | A user commits a write to `/accessAcceptances/acc_u1_1` with `{ uid: u1, fullName: "Other Employee", department: "Санхүү", email: "invalid-email" }`. |

#### How It Was Fixed
Enforced `isValidEmail(data.email)` in `isValidAccessAcceptanceLog` (`firestore.rules:150`) and locked `fullName`, `department`, `unitType`, and `position` to `staffDocAfter(request.auth.uid)` (`firestore.rules:317-320`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Acceptance payload arrives at `/accessAcceptances/{logId}` (`firestore.rules:306`). | Enters `isValidAccessAcceptanceLog(incoming())`. |
| 2 | `isValidEmail(data.email)` rejects malformed `"invalid-email"` (`firestore.rules:150`), and `incoming().email == request.auth.token.email` verifies token match (`firestore.rules:311`). | Invalid or mismatched email fails. |
| 3 | `incoming().fullName == staffDocAfter(request.auth.uid).fullName` and matching `department`, `unitType`, `position` checks reject any snapshot mismatch (`firestore.rules:317-320`). | **Rejected with `PERMISSION_DENIED`** |

#### Conclusion
**Fix Verified** - Compliance acceptance logs are cryptographically bound to the caller's verified Firebase identity and exact staff directory profile.

---

### 4. Oversized or Malformed JSON Backup Import

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unbounded Client-Side File Parsing & State Hydration |
| Impact | Medium |
| Affected File | `src/App.tsx:573-615`, `src/utils/storageSessions.ts` |
| Test Scenario | A user selects a 25 MB JSON file or a JSON object containing 500 session entries or non-array nested properties (`departments: "corrupt"`). |

#### How It Was Fixed
Added pre-parse size validation (`file.size > 10 * 1024 * 1024`), bounded session array count (`1..50`), shape filtering on `id`/`name`, and fallback array normalization in `hydrateReportData`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User selects a 25 MB file in backup import input (`src/App.tsx:573`). | Handler inspects `file.size` before calling `file.text()`. |
| 2 | `file.size > 10 * 1024 * 1024` triggers (`src/App.tsx:579`), setting error notice and returning immediately. | **Aborted Before Parsing** |
| 3 | Smaller malformed JSON with `sessions.length > 50` or non-array fields is blocked at `src/App.tsx:595` or sanitized by `hydrateReportData` (`src/App.tsx:604`). | **Handled Safely** |

#### Conclusion
**Fix Verified** - Oversized or corrupted backup files are rejected or safely normalized before updating React state or local storage.
