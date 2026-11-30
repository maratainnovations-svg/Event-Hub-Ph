# EventHub PH Security Specification

## 1. Data Invariants
1. **User Isolation & Role Integrity**: A user document at `/users/{userId}` may only be created by the matching authenticated user (`request.auth.uid == userId`) with `role == 'client'` and `idStatus == 'pending'`. Users cannot self-assign `admin` or `supplier` roles or self-verify their ID.
2. **PII Protection**: User documents (containing `email`, `dob`, `idImagePreview`) and supplier applications (containing `email`, `phone`) may only be read by the document owner (`uid == request.auth.uid`) or an administrator (`isAdmin()`).
3. **Booking Integrity, ID Guardrail & Terminal Locking**: Bookings can only be created by an authenticated user with a verified ID (`idStatus == 'verified'` on `/users/{uid}`, or `isAdmin()`), with `clientUid == request.auth.uid`, initial `status == 'Pending'`, `reviewed == false`, and `depositAmount == round(packagePrice * 0.05)` (positive number). Optional `depositReference` (<= 60 chars) and `depositProofImage` (<= 160,000 chars) are strictly bounded. Once a booking reaches `'Declined'` or `'Cancelled'`, non-admins cannot mutate it.
4. **Verified Reviews**: A review in `/reviews/{reviewId}` requires an existing booking belonging to `request.auth.uid` whose `status == 'Completed'` and must be written atomically with setting `reviewed = true` on that booking (`getAfter`).
5. **Master Gate Chat Isolation**: Messages in `/chats/{chatId}/messages/{messageId}` can only be read or created by participants (`clientUid` or `supplierOwnerUid`) verified via the parent `/chats/{chatId}` document (and `resource.data` checks on `list` queries). Optional `imageDataUrl` attachments are strictly bounded to `<= 180,000` characters, and messages must include either non-empty `text` or `imageDataUrl`.
6. **Admin-Only Governance**: Only verified admins (`maratainnovations@gmail.com`, `johnmichaelmarata021999@gmail.com`, or `/admins/{uid}` with `email_verified == true`) can approve/reject supplier applications, verify client IDs, moderate `/supplierReports`, or modify `/platformSettings/commission`.
7. **Strict Timestamps & Key Whitelists**: All `create` operations validate `createdAt == request.time`; all `update` operations validate `updatedAt == request.time`, immutable ownership fields, and `affectedKeys().hasOnly(...)` action branches.
8. **Supplier Report Isolation**: Reports in `/supplierReports/{reportId}` can only be created with `reporterUid == request.auth.uid` and `status == 'Open'` (and verified `bookingId` ownership if linked), read only by the reporter or admins, and updated only by admins.
9. **ID Verification Chat Isolation**: Threads in `/idVerificationChats/{userId}` and messages in `/idVerificationChats/{userId}/messages/{messageId}` are strictly restricted to the matching user (`request.auth.uid == userId`) or a verified admin (`isAdmin()`). Users can only send messages with `senderRole == 'user'`, and only verified admins can send messages with `senderRole == 'admin'`.
10. **Supplier Branding & Rating Integrity**: Suppliers may only update their own `bio`, `businessLogo`, `coverPhoto`, `businessCategories`, `packages`, `bookedDays`, and `blockedDates` on `/suppliers/{supplierId}`. Fields controlling reputation and visibility (`rating`, `reviewCount`, `isActive`, `isFeatured`, `completedBookings`, `ownerUid`) are locked to verified administrators.
11. **Event-Specific Package Governance**: Documents in `/supplierPackages/{packageId}` may only be created, updated, or deleted by the verified supplier owner (verified against `/suppliers/{supplierId}.ownerUid`) or an admin. Inactive packages (`isActive == false`) are hidden from other clients' reads while remaining accessible to the owner and admins. Historical `Booking` documents retain snapshot fields (`packageId`, `packageDuration`, `packageInclusions`, `selectedEventCategory`) independently of package edits or deletions.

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
13. **Supplier Rating / Featured Tampering**: `PATCH /suppliers/{supplierId}` by supplier owner attempting to modify `rating`, `reviewCount`, or `isFeatured` -> `PERMISSION_DENIED`.
14. **Unauthorized Package Mutation**: `POST /supplierPackages/{pkgId}` or `PATCH /supplierPackages/{pkgId}` by another user who is not the supplier owner -> `PERMISSION_DENIED`.

