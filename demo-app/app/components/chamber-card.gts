import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

const VOTES = [
  { vote: 'approved', verdict: 'APPROVED // 可決' },
  { vote: 'rejected', verdict: 'REJECTED // 否決' },
  { vote: 'deliberating', verdict: 'DELIBERATING // 審議中' },
] as const;

/** Eva's vote card: the markup of `.eva-card-chamber`, cycling its vote on click. */
export default class ChamberCard extends Component {
  @tracked index = 0;

  get current() {
    return VOTES[this.index]!;
  }

  cycle = () => {
    this.index = (this.index + 1) % VOTES.length;
  };

  <template>
    <button
      type="button"
      class="card eva-card-chamber"
      data-vote={{this.current.vote}}
      {{on "click" this.cycle}}
    >
      <span class="eva-chamber-code">NODE-02 · CLICK TO CYCLE</span>
      <span class="eva-chamber-name">CORTEX·2</span>
      <span class="eva-chamber-verdict">{{this.current.verdict}}</span>
    </button>
  </template>
}
