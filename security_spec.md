# Security Specification & Payload-First TDD — Buku Kerja Guru SMP

## 1. Data Invariants
1. **Master Identity & Role Invariant**: Only verified Google accounts (`request.auth.token.email_verified == true`) may read or write any data. Users cannot self-assign `role: "admin"` when creating or updating `/users/{uid}`. Only bootstrapped admins (`istanto60@guru.smp.belajar.id`) or UIDs present in `/admins/{uid}` have administrative privileges.
2. **PII Isolation Invariant**: Email addresses are strictly isolated to `/admins/{uid}`, `/users/{uid}`, and `/teacherBindings/{bindingId}`. Non-admin users may only read their own `/users/{request.auth.uid}` document or their own matching `/teacherBindings` record. Operational collections (`/teachers`, `/students`, `/classes`, `/schedules`) contain zero email or phone PII.
3. **Referential Integrity Invariant**: Attendance records, teaching journals, formative sessions, curriculum progress, and student grades MUST reference an existing `/classes/{classId}` and `/subjects/{subjectId}` on creation to prevent orphaned records.
4. **Author Ownership & Anti-Spoofing Invariant**: Teacher-authored records (`journals`, `attendanceRecords`, `formativeSessions`, `studentGrades`) MUST enforce `incoming().authorUid == request.auth.uid` on create and keep `authorUid` and `createdAt` immutable on update.
5. **Temporal & Volumetric Integrity**: All `createdAt` / `updatedAt` timestamps MUST equal `request.time`. All IDs match `^[a-zA-Z0-9_\-]+$` with length $\le 128$. All arrays (`subjectIds`, `periods`, `latihanScores`, `uhScores`) are strictly bounded ($\le 10$ or $\le 12$ items).
6. **Subcollection Master Gate**: Subcollections `/attendanceRecords/{recordId}/entries/{studentId}` and `/formativeSessions/{sessionId}/entries/{studentId}` verify parent document existence via `get()` / `exists()` or `existsAfter()` during batched writes.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unverified Email Spoof**: Request with `email: "istanto60@guru.smp.belajar.id"` and `email_verified: false` writing to `/schoolSettings/default`.
2. **Self-Assigned Admin Escalation**: Non-admin user creating `/users/{uid}` with `role: "admin"`.
3. **Role Mutation on Profile Update**: Non-admin user updating `/users/{uid}` changing `role` from `"guru"` to `"admin"`.
4. **Ghost Field Shadow Write**: Teacher creating `/journals/{id}` with an extra unallowed key `isApprovedByPrincipal: true`.
5. **ID Poisoning**: User creating `/journals/invalid$id!with*spaces` or a 500-char document ID.
6. **Blanket List Scraping on PII**: Non-admin user calling `list` on `/users` or `/teacherBindings` without matching own email.
7. **Orphaned Journal Creation**: Teacher creating `/journals/{id}` referencing a non-existent `classId: "nonexistent_99Z"`.
8. **Author UID Spoofing**: Teacher creating `/journals/{id}` with `authorUid: "another_teacher_uid"`.
9. **Client Timestamp Forgery**: Creating `/journals/{id}` with a client-supplied past timestamp instead of `request.time`.
10. **Immutable Field Overwrite**: Updating `/journals/{id}` attempting to modify `createdAt` or `authorUid`.
11. **Unbounded Array Exhaustion**: Admin/User updating `/studentGrades/{id}` with `latihanScores` containing 50 elements or non-numeric strings.
12. **Weight Sum / Value Poisoning**: Writing `schoolSettings/default` with `weightFormatif: 999` or string values in numeric fields.
