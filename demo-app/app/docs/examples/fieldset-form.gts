import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export default class PilotForm extends Component {
  @tracked sent = '';

  submit = (event: Event) => {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.sent = ['pilot', 'unit']
      .map((name) => data.get(name) as string)
      .join(' / ');
  };

  <template>
    <form {{on "submit" this.submit}}>
      <fieldset class="fieldset">
        <legend class="fieldset-legend">Assignment</legend>
        <label class="label" for="form-pilot">Pilot</label>
        <input id="form-pilot" name="pilot" class="input" required />
        <label class="label" for="form-unit">Unit</label>
        <select id="form-unit" name="unit" class="select">
          <option>Unit-00</option>
          <option>Unit-01</option>
        </select>
        <button type="submit" class="btn btn-primary">Assign</button>
      </fieldset>
    </form>
    <p role="status">{{this.sent}}</p>
  </template>
}
