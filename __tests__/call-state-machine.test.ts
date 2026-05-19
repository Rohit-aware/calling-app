import 'reflect-metadata';
import { CallStateMachine } from '@services/callkeep/call.state-machine';
import type { CallEvent } from '@typings/call.types';

describe('CallStateMachine', () => {
  let machine: CallStateMachine;

  beforeEach(() => {
    machine = new CallStateMachine();
  });

  it('transitions idle → ringing on INCOMING_CALL', () => {
    const event: CallEvent = {
      type: 'INCOMING_CALL',
      session: {} as never,
    };
    expect(machine.transition('idle', event)).toBe('ringing');
  });

  it('transitions ringing → connecting on CALL_ANSWERED', () => {
    const event: CallEvent = { type: 'CALL_ANSWERED' };
    expect(machine.transition('ringing', event)).toBe('connecting');
  });

  it('transitions ringing → ended on CALL_REJECTED', () => {
    const event: CallEvent = { type: 'CALL_REJECTED' };
    expect(machine.transition('ringing', event)).toBe('ended');
  });

  it('transitions connected → reconnecting on CALL_RECONNECTING', () => {
    const event: CallEvent = { type: 'CALL_RECONNECTING' };
    expect(machine.transition('connected', event)).toBe('reconnecting');
  });

  it('returns current status on invalid transition', () => {
    const event: CallEvent = { type: 'CALL_ANSWERED' };
    const result = machine.transition('idle', event);
    expect(result).toBe('idle');
  });

  it('canTransition returns true for valid', () => {
    expect(machine.canTransition('ringing', 'CALL_ANSWERED')).toBe(true);
  });

  it('canTransition returns false for invalid', () => {
    expect(machine.canTransition('idle', 'CALL_ENDED')).toBe(false);
  });
});
