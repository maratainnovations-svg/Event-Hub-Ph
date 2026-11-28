/**
 * Security Rule Verification Suite for EventHub PH ("Dirty Dozen" Adversarial Payloads)
 * Designed for @firebase/rules-unit-testing against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update';
  actor: 'client_a' | 'client_b' | 'unverified_admin_spoof' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Admin Escalation on user creation',
    collectionPath: 'users/client_a',
    operation: 'create',
    actor: 'client_a',
    payload: { uid: 'client_a', role: 'admin', idStatus: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Verify ID Bypass on user update',
    collectionPath: 'users/client_a',
    operation: 'update',
    actor: 'client_a',
    payload: { idStatus: 'verified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    collectionPath: 'users/client_a',
    operation: 'get',
    actor: 'client_b',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Admin Spoof',
    collectionPath: 'platformSettings/commission',
    operation: 'update',
    actor: 'unverified_admin_spoof',
    payload: { commissionRate: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Blanket Application Scraping',
    collectionPath: 'supplierApplications',
    operation: 'list',
    actor: 'client_b',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Booking Spoof Status on Create',
    collectionPath: 'bookings/booking_1',
    operation: 'create',
    actor: 'client_a',
    payload: { clientUid: 'client_a', status: 'Confirmed', isPast: false, reviewed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Booking Ghost Field Injection',
    collectionPath: 'bookings/booking_2',
    operation: 'create',
    actor: 'client_a',
    payload: { clientUid: 'client_a', status: 'Pending', adminOverride: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Terminal State Re-open on Cancelled Booking',
    collectionPath: 'bookings/booking_cancelled',
    operation: 'update',
    actor: 'client_a',
    payload: { status: 'Confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Fake Review Without Completed Booking',
    collectionPath: 'reviews/review_fake',
    operation: 'create',
    actor: 'client_a',
    payload: { bookingId: 'non_existent_booking', clientUid: 'client_a', rating: 5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Chat Eavesdropping by Non-Participant',
    collectionPath: 'chats/chat_a_1/messages/msg_1',
    operation: 'get',
    actor: 'client_b',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized / Malformed Document ID Poisoning',
    collectionPath: `bookings/${'a'.repeat(200)}`,
    operation: 'create',
    actor: 'client_a',
    payload: { clientUid: 'client_a', status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Commission Tampering by Non-Admin',
    collectionPath: 'platformSettings/commission',
    operation: 'update',
    actor: 'client_a',
    payload: { commissionRate: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Cross-User ID Verification Chat Read',
    collectionPath: 'idVerificationChats/client_a',
    operation: 'get',
    actor: 'client_b',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Admin SenderRole Spoof in ID Verification Chat',
    collectionPath: 'idVerificationChats/client_a/messages/msg_spoof',
    operation: 'create',
    actor: 'client_a',
    payload: { userUid: 'client_a', senderUid: 'client_a', senderRole: 'admin', text: 'Verified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Unverified ID User Booking Creation Blocked',
    collectionPath: 'bookings/booking_unverified',
    operation: 'create',
    actor: 'client_b',
    payload: { clientUid: 'client_b', status: 'Pending', isPast: false, reviewed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 16,
    name: 'Review Creation on Non-Completed Booking Blocked',
    collectionPath: 'reviews/review_pending_bk',
    operation: 'create',
    actor: 'client_a',
    payload: { bookingId: 'booking_confirmed_not_completed', clientUid: 'client_a', rating: 5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 17,
    name: 'Oversized Chat Image Attachment Blocked',
    collectionPath: 'chats/chat_a_1/messages/msg_oversized_img',
    operation: 'create',
    actor: 'client_a',
    payload: {
      senderUid: 'client_a',
      senderRole: 'client',
      clientUid: 'client_a',
      supplierOwnerUid: 'system',
      text: '',
      imageDataUrl: `data:image/jpeg;base64,${'a'.repeat(190000)}`,
    },
    expected: 'PERMISSION_DENIED',
  },
];
