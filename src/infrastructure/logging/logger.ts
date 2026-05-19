import { getFormattedTimestamp } from "./utils";

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface ILogger {
  debug(message: string, context?: Readonly<Record<string, unknown>>): void;
  info(message: string, context?: Readonly<Record<string, unknown>>): void;
  warn(message: string, context?: Readonly<Record<string, unknown>>): void;
  error(message: string, error?: unknown, context?: Readonly<Record<string, unknown>>): void;
}

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : true;


function formatMessage(
  level: LogLevel,
  tag: string,
  message: string,
  context?: Readonly<Record<string, unknown>>,
): string {
  const timestamp = getFormattedTimestamp();
  const ctx = context ? ` | ${JSON.stringify(context)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] [${tag}] ${message}${ctx}`;
}

class Logger implements ILogger {
  public constructor(private readonly tag: string) { }

  public debug(message: string, context?: Readonly<Record<string, unknown>>): void {
    if (!isDev) return;
    // eslint-disable-next-line no-console
    console.debug(formatMessage('debug', this.tag, message, context));
  }

  public info(message: string, context?: Readonly<Record<string, unknown>>): void {
    if (!isDev) return;
    // eslint-disable-next-line no-console
    console.info(formatMessage('info', this.tag, message, context));
  }

  public warn(message: string, context?: Readonly<Record<string, unknown>>): void {
    // eslint-disable-next-line no-console
    console.warn(formatMessage('warn', this.tag, message, context));
  }

  public error(
    message: string,
    error?: unknown,
    context?: Readonly<Record<string, unknown>>,
  ): void {
    const errContext: Record<string, unknown> = {
      ...context,
      ...(error instanceof Error
        ? { errorMessage: error.message, stack: error.stack }
        : { rawError: String(error) }),
    };
    console.error(formatMessage('error', this.tag, message, errContext));
  }
}

export function createLogger(tag: string): ILogger {
  return new Logger(tag);
}
