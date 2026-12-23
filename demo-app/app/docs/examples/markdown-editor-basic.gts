import Component from '@glimmer/component';
import MilkdownEditor from 'milkdown-ember/components/milkdown-editor';

const BRIEFING = `## Sortie order

Hold at the **Geofront**.`;

export default class Briefing extends Component {
  markdown = BRIEFING;

  save = (markdown: string) => (this.markdown = markdown);

  <template>
    <MilkdownEditor @value={{BRIEFING}} @onChange={{this.save}} />
  </template>
}
