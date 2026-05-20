import { parseNotificationData } from '@typings/schemas';

describe('parseNotificationData', () => {
  const valid = {
    type: 'incoming_call',
    uuid: '550e8400-e29b-41d4-a716-446655440000',
    meetingId: 'mtg-123',
    callType: 'video',
    callerId: 'user-1',
    callerName: 'Alice',
    token: 'tok_abc123',
  };

  it('parses valid payload', () => {
    const result = parseNotificationData(valid);
    expect(result).not.toBeNull();
    if (result && result.type === 'incoming_call') {
      expect(result.callerName).toBe('Alice');
    } else {
      throw new Error('Expected result to be incoming_call');
    }
  });

  it('parses cancel_call payload', () => {
    const cancel = {
      type: 'cancel_call',
      uuid: '550e8400-e29b-41d4-a716-446655440000',
    };
    const result = parseNotificationData(cancel);
    expect(result).not.toBeNull();
    expect(result?.type).toBe('cancel_call');
    expect(result?.uuid).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('returns null for missing required field', () => {
    const { meetingId: _, ...invalid } = valid;
    expect(parseNotificationData(invalid as Record<string, string>)).toBeNull();
  });

  it('returns null for invalid uuid', () => {
    expect(parseNotificationData({ ...valid, uuid: 'not-a-uuid' })).toBeNull();
  });

  it('returns null for invalid callType', () => {
    expect(parseNotificationData({ ...valid, callType: 'video_hd' })).toBeNull();
  });
});
