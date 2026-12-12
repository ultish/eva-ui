import type { TOC } from '@ember/component/template-only';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { THEMES, type Theme } from '../theme.ts';

const isSame = (a: Theme, b: Theme) => a === b;

export default <template>
  <div class="join" role="group" aria-label="Theme">
    {{#each THEMES as |theme|}}
      <button
        type="button"
        class="btn btn-sm join-item {{if (isSame theme @active) 'btn-primary'}}"
        aria-current={{if (isSame theme @active) "true"}}
        {{on "click" (fn @onSelect theme)}}
      >{{theme}}</button>
    {{/each}}
  </div>
</template> satisfies TOC<{
  Args: { active: Theme; onSelect: (theme: Theme) => void };
}>;
