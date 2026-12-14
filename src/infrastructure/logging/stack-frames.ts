/** Skips the message first: it can hold data, and even lines that look alike. */
export function stackFrames(stack: string, message: string): string {
  return stack
    .slice(stack.indexOf(message) + message.length)
    .split('\n')
    .filter((line) => line.startsWith('    at '))
    .join('\n');
}
