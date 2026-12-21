# Security Specification — Cuadro Projects

## 1. Data Invariants
- Every document in `/projects/{projectId}` has an immutable `ownerId` matching `request.auth.uid`.
- Only verified authenticated users (`request.auth != null && request.auth.token.email_verified == true`) may create, update, or delete their own projects.
- `get`, `list`, `update`, and `delete` are strictly scoped to `resource.data.ownerId == request.auth.uid`.
- No PII (email, phone, address) is stored in `/projects/{projectId}`.
- `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` is immutable on update and `updatedAt` must equal `request.time`.
- `name` is bounded between 1 and 80 characters.
- `compositionId` is restricted to the enum `['pueblo', 'gyro3d', 'monoliths3d', 'editorial', 'data']`.
- `props` strictly allows only the 15 studio keys with validated types and numeric/string bounds.
- `layers` is strictly bounded to at most 40 elements (`size() <= 40`) with element validation on index 0 when non-empty.
- Document IDs must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
- Unknown shadow fields are rejected on both `create` and `update`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create**: Create `/projects/p1` with `auth = null`. -> DENY
2. **Unverified Email Create**: Create `/projects/p1` with `email_verified = false`. -> DENY
3. **Identity Spoofing Create**: Create `/projects/p1` with `ownerId: "victim-uid"`. -> DENY
4. **Shadow Field Create**: Create `/projects/p1` with extra key `isAdmin: true`. -> DENY
5. **Invalid ID Poisoning**: Create `/projects/bad$id!@#` or 200-char ID. -> DENY
6. **Cross-User Read**: User B calls `get` on User A's project. -> DENY
7. **Unscoped List Query**: User B calls `list` on `/projects` without `where('ownerId', '==', uidB)`. -> DENY
8. **Cross-User Delete**: User B calls `delete` on User A's project. -> DENY
9. **Owner Reassignment Update**: User A updates `ownerId` to User B. -> DENY
10. **Forged Timestamp Update**: User A sets `createdAt` to a new value or `updatedAt` to a client timestamp. -> DENY
11. **Oversized Array / Poisoned Layer**: User A sets `layers` with 41 items or `layers[0]` as a raw string. -> DENY
12. **Value Poisoning in Props**: User A sets `props.title` to a 500-char string or `props.fps` to `"999"`. -> DENY
