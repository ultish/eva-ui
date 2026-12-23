/**
 * The documented components: the hand-written page (content/), the API
 * scripts/docs.mjs generates from the package sources (generated.json), and the
 * examples, each imported twice: to render it and as the text of its source.
 */
import type { ComponentLike } from '@glint/template';
import generated from './generated.json';

export interface Named {
  name: string;
  description: string;
}

export interface Member extends Named {
  type: string;
  required?: boolean;
  default?: string | null;
}

export interface Api {
  components: {
    name: string;
    args: Member[];
    blocks: Member[];
    element: { type: string; description: string } | null;
  }[];
  services: {
    name: string;
    key: string;
    description: string;
    members: Member[];
  }[];
  classes?: {
    name: string;
    signature: string;
    description: string;
    members: Member[];
  }[];
  types: {
    name: string;
    definition: string | null;
    description: string;
    members: Member[];
  }[];
  functions: { name: string; signature: string; description: string }[];
}

interface Content {
  slug: string;
  title: string;
  package: string;
  summary: string;
  purpose: string[];
  install: { text: string; code: string }[];
  examples: { file: string; title: string; text: string }[];
  /** For CSS-only components, in place of a generated API. */
  css?: {
    classes?: Named[];
    markup?: string[];
    attributes?: Named[];
    variables?: Named[];
  };
  /** The gallery specimens this page covers. */
  specimens: string[];
  accessibility: string[];
  themes: string[];
  related: { slug?: string; name: string; note: string }[];
}

export type DocPage = ReturnType<typeof findDoc> & object;

const contents = import.meta.glob<Content>('./content/*.json', {
  eager: true,
  import: 'default',
});
const rendered = import.meta.glob<ComponentLike>('./examples/*.gts', {
  eager: true,
  import: 'default',
});
const sources = import.meta.glob<string>('./examples/*.gts', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const BY_SLUG = new Map(
  Object.values(contents).map((content) => [content.slug, content]),
);

const BY_SPECIMEN = new Map(
  [...BY_SLUG.values()].flatMap((content) =>
    content.specimens.map((specimen) => [specimen, content.slug]),
  ),
);

/** The page that covers a gallery specimen. */
export const docFor = (specimen: string) => BY_SPECIMEN.get(specimen);

export function findDoc(slug: string) {
  const content = BY_SLUG.get(slug);
  if (!content) return undefined;
  return {
    ...content,
    api: (generated as Record<string, Api>)[slug]!,
    examples: content.examples.map((example) => ({
      ...example,
      component: rendered[`./examples/${example.file}.gts`]!,
      source: sources[`./examples/${example.file}.gts`]!,
    })),
    related: content.related.map((related) => ({
      ...related,
      linked: Boolean(related.slug && BY_SLUG.has(related.slug)),
    })),
  };
}
