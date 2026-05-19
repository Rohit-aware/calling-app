import { z } from 'zod';

export const CallTypeSchema = z.enum(['audio', 'video']);

export const CallerInfoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  avatarUrl: z.string().url().optional(),
});

export const AppNotificationDataSchema = z.object({
  type: z.literal('incoming_call'),
  uuid: z.string().uuid(),
  meetingId: z.string().min(1),
  callType: CallTypeSchema,
  callerId: z.string().min(1),
  callerName: z.string().min(1),
  callerAvatarUrl: z.string().url().optional(),
  token: z.string().min(1),
});

export const FCMTokenSchema = z.string().min(1);

export type ValidatedNotificationData = z.infer<typeof AppNotificationDataSchema>;

export function parseNotificationData(
  raw: Record<string, string>,
): ValidatedNotificationData | null {
  const result = AppNotificationDataSchema.safeParse(raw);
  return result.success ? result.data : null;
}
