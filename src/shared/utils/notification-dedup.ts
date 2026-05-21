/**
 * Notification deduplication registry.
 *
 * Prevents duplicate CallKeep displays, navigation, and notifications
 * when both Firestore listener and FCM fire simultaneously.
 *
 * Works across foreground, background, and killed-state restoration.
 * Uses in-memory Map with TTL-based automatic cleanup.
 */

// ─── Constants ───────────────────────────────────────────────────────────────

const DEDUP_TTL_MS = 30_000; // 30 seconds

// ─── Types ───────────────────────────────────────────────────────────────────

interface DedupEntry {
  readonly timestamp: number;
}

// ─── State ───────────────────────────────────────────────────────────────────

const handledCallIds = new Map<string, DedupEntry>();

// ─── Implementation ─────────────────────────────────────────────────────────

function cleanupStaleEntries(): void {
  const now = Date.now();
  for (const [id, entry] of handledCallIds) {
    if (now - entry.timestamp > DEDUP_TTL_MS) {
      handledCallIds.delete(id);
    }
  }
}

/**
 * Check if a call ID has already been handled within the TTL window.
 * Automatically cleans up stale entries on each check.
 */
export function isAlreadyHandled(callId: string): boolean {
  cleanupStaleEntries();
  return handledCallIds.has(callId);
}

/**
 * Mark a call ID as handled. Must be called immediately after
 * deciding to process an incoming call notification.
 */
export function markAsHandled(callId: string): void {
  handledCallIds.set(callId, { timestamp: Date.now() });
}

/**
 * Clear all dedup entries. Used during session cleanup or testing.
 */
export function clearDedup(): void {
  handledCallIds.clear();
}
