import { z } from 'zod';
import { normalizeBackendPayload } from '@shared/utils/normalize-payload';

export const CallTypeSchema = z.enum(['audio', 'video']);

export const CallerInfoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  avatarUrl: z.string().url().optional(),
});

export const CallIdSchema = z.string().refine(val => {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
  const isFirestoreId = /^[a-zA-Z0-9]{20}$/.test(val);
  return isUuid || isFirestoreId;
}, {
  message: "Invalid UUID or Firestore ID",
});

export const CancelCallSchema = z.object({
  type: z.literal('cancel_call'),
  uuid: CallIdSchema,
});

export const CallAcceptedSchema = z.object({
  type: z.literal('call_accepted'),
  uuid: CallIdSchema,
});

export const CallRejectedSchema = z.object({
  type: z.literal('call_rejected'),
  uuid: CallIdSchema,
});

export const AppNotificationDataSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('incoming_call'),
    uuid: CallIdSchema,
    meetingId: z.string().min(1),
    callType: CallTypeSchema,
    callerId: z.string().min(1),
    callerName: z.string().min(1),
    callerAvatarUrl: z.string().url().optional(),
    token: z.string().min(1).optional(),
  }),
  CancelCallSchema,
  CallAcceptedSchema,
  CallRejectedSchema,
]);

export const FCMTokenSchema = z.string().min(1);

export type ValidatedNotificationData = z.infer<typeof AppNotificationDataSchema>;

export function parseNotificationData(
  raw: Record<string, string>,
): ValidatedNotificationData | null {
  const normalized = normalizeBackendPayload(raw);
  const result = AppNotificationDataSchema.safeParse(normalized);
  return result.success ? result.data : null;
}
