import Component from '@glimmer/component';
import MilkdownEditor from 'milkdown-ember/components/milkdown-editor';
import { modifier } from 'ember-modifier';

const BRIEFING = `## Sortie order

Hold at the **Geofront**.`;

// the editor keeps Tab for itself: hand it back, so keyboard users can leave
const tabLeaves = modifier((element: HTMLElement) => {
  const release = (event: KeyboardEvent) => {
    if (event.key === 'Tab') event.stopPropagation();
  };
  element.addEventListener('keydown', release, true);
  return () => element.removeEventListener('keydown', release, true);
});

export default class Briefing extends Component {
  markdown = BRIEFING;

  save = (markdown: string) => (this.markdown = markdown);

  <template>
    <div {{tabLeaves}}>
      <MilkdownEditor @value={{BRIEFING}} @onChange={{this.save}} />
    </div>
  </template>
}
