/**
 * The documented components: the hand-written page (content/), the API
 * scripts/docs.mjs generates from the package sources (generated.json), and the
 * examples, each imported twice: to render it and as the text of its source.
 */
import type { ComponentLike } from '@glint/template';
import { PAGES } from '../pages.ts';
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
  /** The sidebar group, for a page no gallery specimen places. */
  group?: string;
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

// The sources of the gallery pages, and of the demos they are built from.
const galleries = import.meta.glob<string>(
  ['../templates/*.gts', '../components/*-{demo,demos}.gts'],
  { eager: true, query: '?raw', import: 'default' },
);

/** The specimens shown on a gallery page, read from its source. */
function specimensOn(route: string): Set<string> {
  const template = galleries[`../templates/${route}.gts`]!;
  const demos = [
    ...template.matchAll(/'\.\.\/components\/([\w-]+-demos?)\.gts'/g),
  ].map((match) => galleries[`../components/${match[1]}.gts`]!);
  return new Set(
    [template, ...demos].flatMap((source) =>
      [
        ...source.matchAll(/(?:<Specimen\s+@name|data-component)="([^"]+)"/g),
      ].map((match) => match[1]!),
    ),
  );
}

/**
 * Every documented component, grouped as the galleries group them. A page no
 * gallery shows, such as the theme service, is under Foundations.
 */
export const DOC_GROUPS = (() => {
  const shown = PAGES.map((page) => ({
    title: page.title,
    specimens: specimensOn(page.route),
  }));
  const groups = new Map<string, { slug: string; title: string }[]>(
    ['Foundations' as string, ...shown.map((g) => g.title)].map((title) => [
      title,
      [],
    ]),
  );
  for (const { slug, title, specimens, group: named } of BY_SLUG.values()) {
    const group =
      named ??
      [...specimens, slug]
        .map((name) => shown.find((g) => g.specimens.has(name))?.title)
        .find(Boolean);
    groups.get(group ?? 'Foundations')!.push({ slug, title });
  }
  return [...groups]
    .filter(([, pages]) => pages.length)
    .map(([title, pages]) => ({
      title,
      pages: pages.sort((a, b) => a.title.localeCompare(b.title)),
    }));
})();

/**
 * The import statements the examples take from packages other than the
 * framework's: what a reader's module needs to use the component.
 */
function importsOf(sources: string[]) {
  const lines = sources.flatMap((source) =>
    [...source.matchAll(/^import [^;]*?from '([^']+)';/gm)]
      .filter((m) => !/^(\.|@ember|@glimmer|ember-)/.test(m[1]!))
      .map((m) => m[0]),
  );
  return [...new Set(lines)].join('\n');
}

/** Every documented component with the names a reader may know it by. */
export const DOC_INDEX = DOC_GROUPS.flatMap((group) =>
  group.pages.map(({ slug, title }) => {
    const content = BY_SLUG.get(slug)!;
    const api = (generated as Record<string, Api>)[slug]!;
    const names = [
      ...api.components.map((c) => c.name),
      ...api.services.flatMap((s) => [s.name, s.key]),
      ...(api.classes ?? []).map((c) => c.name),
      // exported helpers: `rangeFill`, `systemMapTriad`
      ...api.functions.map((f) => f.name),
    ];
    return {
      slug,
      title,
      group: group.title,
      summary: content.summary,
      names,
      words: [slug, title, ...content.specimens, ...names].map((w) =>
        w.toLowerCase(),
      ),
    };
  }),
);

export function findDoc(slug: string) {
  const content = BY_SLUG.get(slug);
  if (!content) return undefined;
  const examples = content.examples.map((example) => ({
    ...example,
    component: rendered[`./examples/${example.file}.gts`]!,
    source: sources[`./examples/${example.file}.gts`]!,
  }));
  return {
    ...content,
    imports: importsOf(examples.map((example) => example.source)),
    api: (generated as Record<string, Api>)[slug]!,
    examples,
    related: content.related.map((related) => ({
      ...related,
      linked: Boolean(related.slug && BY_SLUG.has(related.slug)),
    })),
  };
}
