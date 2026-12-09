# Security Specification & Payload-First Verification

## 1. Data Invariants
1. Every workspace subcollection document (`controls`, `walkthroughs`, `testingPlans`, `samples`, `evidence`, `exceptions`, `deficiencies`, `remediations`, `retests`, `reports`, `history`) MUST belong to an existing `/workspaces/{workspaceId}` whose `ownerId == request.auth.uid`.
2. Every document ID path variable MUST match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
3. User PII (`email`) is strictly isolated in `/users/{userId}/private/{docId}` and readable/writable only by `request.auth.uid == userId`.
4. All `createdAt` / `updatedAt` timestamps on write MUST equal `request.time` (server timestamp). `ownerId` and `createdAt` are immutable after creation.
5. `history` records are strictly append-only (`allow update, delete: if false` for non-admin).
6. Terminal closed/approved state locks: closed deficiencies, closed remediations, and approved reports cannot be silently overwritten by non-admin updates.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated read/write**: Read `/workspaces/ws-1/controls/CTRL-1` with `auth == null`.
2. **Unverified email write**: Create `/workspaces/ws-1` with `auth.token.email_verified == false`.
3. **Identity spoofing on create**: Create `/workspaces/ws-1` with `ownerId: "victim-uid"` when `auth.uid == "attacker-uid"`.
4. **Shadow field injection**: Create `/workspaces/ws-1/controls/CTRL-1` with extra ghost key `isAdminApproved: true`.
5. **ID poisoning**: Create `/workspaces/ws-1/controls/bad$id` or a 200-char ID.
6. **Cross-tenant list scraping**: Query `list` on `/workspaces/ws-victim/controls` without matching `ownerId`.
7. **PII leak attempt**: `get` `/users/victim-uid/private/contact` as `attacker-uid`.
8. **Orphan subcollection write**: Create `/workspaces/nonexistent-ws/samples/SMP-1` bypassing workspace existence check.
9. **Client timestamp forgery**: Create `/workspaces/ws-1/samples/SMP-1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **Immortal field mutation**: Update `/workspaces/ws-1/controls/CTRL-1` changing `ownerId` or `createdAt`.
11. **Terminal state bypass**: Update an `Approved` assurance report (`reports/{id}`) as non-admin after sign-off.
12. **History tampering**: Update or delete an immutable `/workspaces/{id}/history/{historyId}` audit log entry.
