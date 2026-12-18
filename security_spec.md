# EcoTrack Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict User Ownership**: Every record in `users`, `transportation`, `food_logs`, `energy_logs`, `emission_records`, `recommendations`, `carbon_budgets`, and `achievements` belongs strictly to one authenticated, email-verified user (`userId == request.auth.uid`).
2. **No Cross-User Leakage**: No user may `get`, `list`, `create`, `update`, or `delete` another user's profile, activity logs, budgets, recommendations, or achievements.
3. **Immutable Ownership & Timestamps**: `userId` and `createdAt` (or `unlockedAt`) are immutable after creation; `createdAt` and `updatedAt` must equal `request.time` (server timestamp).
4. **Validated Numeric Bounds**: Distances, quantities, emission factors, CO₂e totals, and carbon budgets must be finite non-negative numbers within realistic upper bounds (`<= 100000` for logs/budgets).
5. **Strict Schema Enforcement**: Every `create` checks `hasAll` and `hasOnly` to block shadow fields; every `update` uses `affectedKeys().hasOnly(...)` combined with full `isValid[Entity](incoming())` validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Profile**: `{ userId: uid, displayName: "A", ..., isAdmin: true }` -> `PERMISSION_DENIED` (blocked by `keys().hasOnly`).
2. **Cross-User Spoof on Transportation Create**: `{ userId: "other_uid", transportType: "Car", ... }` -> `PERMISSION_DENIED` (blocked by `data.userId == request.auth.uid`).
3. **Unverified Email Bypass**: Request with `auth.token.email_verified == false` -> `PERMISSION_DENIED`.
4. **ID Poisoning**: Document ID > 128 chars or containing invalid symbols (`../admin`) -> `PERMISSION_DENIED` (blocked by `isValidId`).
5. **Negative Emission Forgery**: `{ ..., co2eKg: -500 }` on `transportation` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `{ ..., createdAt: Timestamp(2020-01-01) }` -> `PERMISSION_DENIED` (`createdAt == request.time`).
7. **Unbounded String DoS**: `{ ..., rationale: "<100KB string>" }` on `recommendations` -> `PERMISSION_DENIED` (`size() <= 600`).
8. **Invalid Enum Injection**: `{ ..., category: "Nuclear" }` on `food_logs` -> `PERMISSION_DENIED`.
9. **Unbounded Array Injection**: `{ ..., actionSteps: [100 items] }` on `recommendations` -> `PERMISSION_DENIED` (`size() <= 5`).
10. **Blanket List Scraping**: `list` query on `transportation` without `where('userId', '==', uid)` -> `PERMISSION_DENIED` (`resource.data.userId == request.auth.uid`).
11. **Ownership Hijack on Update**: `update` changing `userId` on `carbon_budgets/{uid}` -> `PERMISSION_DENIED` (`incoming().userId == existing().userId`).
12. **PII Cross-User Read**: `get` on `/users/other_uid` by authenticated non-owner -> `PERMISSION_DENIED`.
