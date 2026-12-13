import { pageTitle } from 'ember-page-title';
import MilkdownEditor from 'milkdown-ember/components/milkdown-editor';
import Specimen from '../components/specimen.gts';
import ChoicesDemo from '../components/choices-demo.gts';
import { rangeFill } from 'eva-ember';

const BRIEFING = `# Operation Yashima

Route **all** power to the positron rifle. Confirm with \`magi.vote()\` and the [MAGI log](#magi).

## Sequence

- Charge the capacitors
- Lock the sight

> The second shot is not guaranteed.

\`\`\`js
const sync = 41.3; // percent
\`\`\`

| Unit | Role |
| ---- | ---- |
| EVA-00 | Shield |
| EVA-01 | Rifle |
`;

<template>
  {{pageTitle "Forms"}}

  <div class="grid gap-8 md:grid-cols-2">
    <Specimen @name="input" @title="Input and textarea">
      <fieldset class="fieldset">
        <legend class="fieldset-legend">Callsign</legend>
        <input class="input w-full" placeholder="type here" />
        <textarea
          class="textarea w-full"
          rows="3"
          placeholder="notes"
        ></textarea>
      </fieldset>
    </Specimen>

    <Specimen @name="select" @title="Select">
      <fieldset class="fieldset">
        <legend class="fieldset-legend">Sector</legend>
        <select class="select w-full">
          <option>Geofront</option>
          <option>Tokyo-3</option>
        </select>
      </fieldset>
    </Specimen>

    <Specimen @name="choices" @title="Select list (choices-ember)">
      <ChoicesDemo />
    </Specimen>

    <Specimen @name="checkbox" @title="Checkbox">
      <label class="eva-row">
        <input type="checkbox" class="checkbox" checked />
        <span class="eva-row-label">LCL Pressurization</span>
        <span class="eva-jp">LCL注水</span>
      </label>
      <label class="eva-row">
        <input type="checkbox" class="checkbox" />
        <span class="eva-row-label">Umbilical Cable Lock</span>
        <span class="eva-jp">外部電源</span>
      </label>
    </Specimen>

    <Specimen @name="radio" @title="Radio">
      <label class="eva-row">
        <input type="radio" name="r" class="radio" checked />
        <span class="eva-row-label">Radio</span>
        <span class="eva-jp">選択</span>
      </label>
    </Specimen>

    <Specimen @name="switch" @title="Switch">
      <label class="flex items-center gap-3">
        <input type="checkbox" class="toggle" checked />
        Toggle
      </label>
      <label class="flex items-center gap-3">
        <input type="checkbox" class="toggle" />
        Toggle off
      </label>
    </Specimen>

    <Specimen @name="slider" @title="Slider">
      <input
        type="range"
        class="range w-full"
        min="0"
        max="100"
        value="40"
        aria-label="Slider"
        {{rangeFill}}
      />
    </Specimen>

    <Specimen @name="file-input" @title="File input">
      <input type="file" class="file-input w-full" aria-label="Mission file" />
    </Specimen>

    <Specimen @name="fieldset" @title="Fieldset">
      <fieldset class="fieldset bg-base-200 border border-base-300 p-4">
        <legend class="fieldset-legend">Pilot registration</legend>
        <label class="label" for="pilot-name">Name</label>
        <input id="pilot-name" class="input w-full" />
        <label class="label" for="pilot-unit">Unit</label>
        <input id="pilot-unit" class="input w-full" />
        <p class="label">Third Child and later.</p>
      </fieldset>
    </Specimen>
  </div>

  <Specimen @name="markdown-editor" @title="Markdown editor (milkdown-ember)">
    <MilkdownEditor @value={{BRIEFING}} />
  </Specimen>
</template>
