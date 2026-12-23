import type { TOC } from '@ember/component/template-only';

/**
 * `code` spans and [links](https://…) in the hand-written prose, which is
 * markdown in the .md files.
 */
const spans = (text: string) =>
  text.split('`').flatMap((part, i) =>
    i % 2 === 1
      ? [{ part, code: true, href: '' }]
      : part.split(/(\[[^\]]+\]\([^)]+\))/).map((piece) => {
          const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(piece);
          return {
            part: link?.[1] ?? piece,
            code: false,
            href: link?.[2] ?? '',
          };
        }),
  );

export default <template>
  {{#each (spans @text) as |span|~}}
    {{~#if span.code~}}
      <code
        class="[font-family:var(--eva-mono)] break-words"
      >{{span.part}}</code>
    {{~else if span.href~}}
      <a class="link link-primary" href={{span.href}}>{{span.part}}</a>
    {{~else~}}
      {{span.part}}
    {{~/if~}}
  {{~/each}}
</template> satisfies TOC<{ Args: { text: string } }>;
