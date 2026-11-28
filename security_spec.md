# EventHub PH Security Specification

## 1. Data Invariants
1. **User Isolation & Role Integrity**: A user document at `/users/{userId}` may only be created by the matching authenticated user (`request.auth.uid == userId`) with `role == 'client'` and `idStatus == 'pending'`. Users cannot self-assign `admin` or `supplier` roles or self-verify their ID.
2. **PII Protection**: User documents (containing `email`, `dob`, `idImagePreview`) and supplier applications (containing `email`, `phone`) may only be read by the document owner (`uid == request.auth.uid`) or an administrator (`isAdmin()`).
3. **Booking Integrity & Terminal Locking**: Bookings can only be created by the authenticated `clientUid == request.auth.uid` with initial `status == 'Pending'`, `reviewed == false`, and `depositAmount == round(packagePrice * 0.05)` (positive number). Once a booking reaches `'Declined'` or `'Cancelled'`, non-admins cannot mutate it.
4. **Verified Reviews**: A review in `/reviews/{reviewId}` requires an existing booking belonging to `request.auth.uid` that is completed/past (`isPast == true` or `status == 'Completed'`) and must be written atomically with setting `reviewed = true` on that booking (`getAfter`).
5. **Master Gate Chat Isolation**: Messages in `/chats/{chatId}/messages/{messageId}` can only be read or created by participants (`clientUid` or `supplierOwnerUid`) verified via the parent `/chats/{chatId}` document (and `resource.data` checks on `list` queries).
6. **Admin-Only Governance**: Only verified admins (`maratainnovations@gmail.com`, `johnmichaelmarata021999@gmail.com`, or `/admins/{uid}` with `email_verified == true`) can approve/reject supplier applications, verify client IDs, moderate `/supplierReports`, or modify `/platformSettings/commission`.
7. **Strict Timestamps & Key Whitelists**: All `create` operations validate `createdAt == request.time`; all `update` operations validate `updatedAt == request.time`, immutable ownership fields, and `affectedKeys().hasOnly(...)` action branches.
8. **Supplier Report Isolation**: Reports in `/supplierReports/{reportId}` can only be created with `reporterUid == request.auth.uid` and `status == 'Open'` (and verified `bookingId` ownership if linked), read only by the reporter or admins, and updated only by admins.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: `POST /users/{uid}` with `role: 'admin'` by non-admin user -> `PERMISSION_DENIED`.
2. **Self-Verify ID Bypass**: `PATCH /users/{uid}` updating `idStatus: 'verified'` by non-admin owner -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: `GET /users/{otherUid}` by another signed-in user -> `PERMISSION_DENIED`.
4. **Unverified Email Spoof**: Request with `email == 'maratainnovations@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
5. **Blanket Application Scraping**: `LIST /supplierApplications` without `applicantUid == request.auth.uid` as non-admin -> `PERMISSION_DENIED`.
6. **Booking Spoof Status**: `POST /bookings/{id}` with `status: 'Confirmed'` directly by client -> `PERMISSION_DENIED`.
7. **Booking Ghost Field Injection**: `POST /bookings/{id}` adding undeclared field `adminOverride: true` -> `PERMISSION_DENIED`.
8. **Terminal State Re-open**: `PATCH /bookings/{id}` changing `status` from `'Cancelled'` back to `'Confirmed'` by non-admin -> `PERMISSION_DENIED`.
9. **Fake Review Without Booking**: `POST /reviews/{id}` referencing a non-existent or another user's `bookingId` -> `PERMISSION_DENIED`.
10. **Chat Eavesdropping**: `GET /chats/{chatId}/messages/{msgId}` by a third party not listed as `clientUid` or `supplierOwnerUid` -> `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: `POST /bookings/{id}` where `id` is 200 characters or contains spaces/slashes -> `PERMISSION_DENIED`.
12. **Commission Tampering**: `PATCH /platformSettings/commission` with `commissionRate: 0` by a non-admin -> `PERMISSION_DENIED`.
