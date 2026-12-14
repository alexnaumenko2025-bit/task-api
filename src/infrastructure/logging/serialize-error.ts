import { stackFrames } from './stack-frames.js';

/** An error message can carry query parameters or input, so it is dropped. */
export function serializeError(error: unknown): object {
  const { name, type, code, stack, message } = (error ?? {}) as {
    name?: string;
    type?: string;
    code?: unknown;
    stack?: string;
    message?: string;
  };

  return {
    type: type ?? name ?? 'Unknown error',
    code: typeof code === 'string' ? code : undefined,
    stack: stack && stackFrames(stack, message ?? ''),
  };
}
