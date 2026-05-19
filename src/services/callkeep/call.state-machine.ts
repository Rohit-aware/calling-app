import { injectable } from 'tsyringe';
import { createLogger } from '@infrastructure/logging/logger';
import type { CallStatus, CallEvent } from '@typings/call.types';

type Transition = Readonly<Partial<Record<CallStatus, CallStatus>>>;

const TRANSITIONS: Readonly<Record<CallEvent['type'], Transition>> = {
  INCOMING_CALL: { idle: 'ringing' },
  CALL_ANSWERED: { ringing: 'connecting' },
  CALL_REJECTED: { ringing: 'ended' },
  CALL_ENDED: { connecting: 'ended', connected: 'ended', reconnecting: 'ended' },
  CALL_FAILED: { connecting: 'failed', connected: 'failed', reconnecting: 'failed' },
  CALL_RECONNECTING: { connected: 'reconnecting' },
  CALL_RECONNECTED: { reconnecting: 'connected' },
  CALL_MISSED: { ringing: 'missed' },
};

export interface ICallStateMachine {
  transition(current: CallStatus, event: CallEvent): CallStatus;
  canTransition(current: CallStatus, eventType: CallEvent['type']): boolean;
}

const logger = createLogger('CallStateMachine');

@injectable()
export class CallStateMachine implements ICallStateMachine {
  public canTransition(current: CallStatus, eventType: CallEvent['type']): boolean {
    return current in (TRANSITIONS[eventType] ?? {});
  }

  public transition(current: CallStatus, event: CallEvent): CallStatus {
    const allowed = TRANSITIONS[event.type];
    const next = allowed[current];

    if (!next) {
      logger.warn('Invalid state transition', { current, event: event.type });
      return current;
    }

    logger.info('State transition', { from: current, to: next, event: event.type });
    return next;
  }
}
