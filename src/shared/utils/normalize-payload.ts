/**
 * Normalizes FCM payload from Fcm_Call_Backend into the client's expected format.
 *
 * Backend sends:  { event, callId, ... }
 * Client expects: { type, uuid, ... }
 *
 * This is the SINGLE place where backend→client field mapping lives.
 */

// ─── Constants ───────────────────────────────────────────────────────────────

const FIELD_MAP_EVENT = 'event';
const FIELD_MAP_TYPE = 'type';
const FIELD_MAP_CALL_ID = 'callId';
const FIELD_MAP_UUID = 'uuid';
const EVENT_CALL_ENDED = 'call_ended';
const EVENT_CANCEL_CALL = 'cancel_call';

// ─── Implementation ─────────────────────────────────────────────────────────

export function normalizeBackendPayload(
  raw: Readonly<Record<string, string>>,
): Record<string, string> {
  const normalized: Record<string, string> = { ...raw };

  // Map event → type
  if (normalized[FIELD_MAP_EVENT] && !normalized[FIELD_MAP_TYPE]) {
    let eventType = normalized[FIELD_MAP_EVENT];

    // Backend sends call_ended; client treats it as cancel_call (dismiss incoming UI)
    if (eventType === EVENT_CALL_ENDED) {
      eventType = EVENT_CANCEL_CALL;
    }

    normalized[FIELD_MAP_TYPE] = eventType;
    delete normalized[FIELD_MAP_EVENT];
  }

  // Map callId → uuid
  if (normalized[FIELD_MAP_CALL_ID] && !normalized[FIELD_MAP_UUID]) {
    normalized[FIELD_MAP_UUID] = normalized[FIELD_MAP_CALL_ID];
    delete normalized[FIELD_MAP_CALL_ID];
  }

  return normalized;
}
