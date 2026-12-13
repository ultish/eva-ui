/**
 * The keys that move within a group that is one Tab stop: returns the index to
 * move to, wrapping, or undefined for any other key.
 */
export function rovingIndex(
  key: string,
  from: number,
  length: number,
): number | undefined {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (from + 1) % length;
  if (key === 'ArrowLeft' || key === 'ArrowUp') {
    return (from - 1 + length) % length;
  }
  return undefined;
}

export function focusSibling(current: EventTarget | null, index: number): void {
  const group = (current as HTMLElement).parentElement!;
  group.querySelectorAll<HTMLElement>(':scope > button')[index]?.focus();
}
