/** The three theme names, in display order. */
export const THEMES = ['eva-original', 'eva-modern', 'eva-mono'] as const;

/** One of the names in `THEMES`. */
export type Theme = (typeof THEMES)[number];

/** The theme named by `value`, or `undefined` for anything else. Use it on a URL or stored value. */
export function parseTheme(value: unknown): Theme | undefined {
  return THEMES.find((theme) => theme === value);
}
