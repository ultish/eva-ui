export const THEMES = ['eva-original', 'eva-modern', 'eva-mono'] as const;

export type Theme = (typeof THEMES)[number];

export function parseTheme(value: string | null): Theme | undefined {
  return THEMES.find((theme) => theme === value);
}
