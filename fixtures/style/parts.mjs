// Markup for the local style check. Each part is the reference element
// (Eva class names, reference/evangelion-react/styles) and the demo element
// (daisyUI class names). Same text on both sides. Add a component by appending
// to COMPONENTS; then run `pnpm check:styles <name> --update`.
//
// Optional part keys:
//   reference  omit it when Eva has no counterpart. The demo reading is frozen
//              and nothing is compared (listed in docs/COVERAGE.md).
//   pseudo     { reference?, demo? }: read this pseudo-element of data-part.
//   shadow     read the node with this id in the demo element's browser shadow tree.
//   props      extra properties, for boxes whose size does not depend on text.
//   referenceFrom  { selector, props }: the reference reads these properties from
//              that descendant, where Eva splits one demo box over two elements.
//   press      also read `scale` while the mouse holds the part down.

const THEMES = [
  { id: 'eva-original', fui: false, reference: 'amber' },
  { id: 'eva-modern', fui: true, reference: 'modern' },
  { id: 'eva-mono', fui: true, reference: 'mono' },
];

function button(part, variant) {
  const label = part[0].toUpperCase() + part.slice(1);
  const disabled = part === 'disabled';
  const off = disabled ? ' disabled' : '';
  const refVariant = variant ? ` data-variant="${variant}"` : '';
  const demoClass = variant ? `btn btn-${variant}` : 'btn';
  return {
    part,
    focus: !disabled,
    reference: `<button type="button" class="eu-btn"${refVariant}${off} data-part="${part}">${label}</button>`,
    demo: `<button type="button" class="${demoClass}"${off} data-part="${part}">${label}</button>`,
  };
}

function badge(part, variant, demoClass, label) {
  const refVariant = variant ? ` data-variant="${variant}"` : '';
  const extra = demoClass ? ` ${demoClass}` : '';
  return {
    part,
    focus: false,
    reference: `<span class="eu-badge"${refVariant} data-part="${part}">${label}</span>`,
    demo: `<span class="badge${extra}" data-part="${part}">${label}</span>`,
  };
}

const BOX = ['width', 'height'];

/** One element per side. `attrs` is added to the element that is read. */
function part(name, reference, demo, extra = {}) {
  const mark = (html) => html?.replace(' %>', ` data-part="${name}">`);
  return {
    part: name,
    focus: false,
    ...extra,
    reference: mark(reference),
    demo: mark(demo),
  };
}

/** Checkbox or radio inside Eva's row. */
function choice(kind, box, ref, demoInput) {
  const on = (checked) => (checked ? ' data-checked aria-checked="true"' : ' aria-checked="false"');
  const out = [
    part('row', `<label class="eu-${kind}-row" %><button type="button" class="${box}" tabindex="-1"></button><span class="eu-check-label">Cable lock</span><span class="eu-check-jp">注水</span></label>`, `<label class="eva-row" %><input type="${demoInput}" class="${demoInput}" tabindex="-1" aria-label="row"><span class="eva-row-label">Cable lock</span><span class="eva-jp">注水</span></label>`, { props: ['touchAction', 'boxHeight', 'webkitTapHighlightColor'] }),
    part('label', `<span class="eu-check-label" %>Cable lock</span>`, `<span class="eva-row-label" %>Cable lock</span>`),
    part('jp', `<span class="eu-check-jp" %>注水</span>`, `<span class="eva-jp" %>注水</span>`),
  ];
  for (const checked of [false, true]) {
    const state = checked ? 'checked' : 'unchecked';
    out.push(
      part(
        `box-${state}`,
        `<button type="button" role="${kind === 'check' ? 'checkbox' : 'radio'}" class="${box}"${on(checked)} %></button>`,
        `<input type="${demoInput}" name="${kind}-${state}" class="${demoInput}"${checked ? ' checked' : ''} aria-label="${state}" %>`,
        { focus: true, press: kind === 'check', props: BOX },
      ),
    );
  }
  out.push(
    part(
      'mark',
      ref,
      `<input type="${demoInput}" name="${kind}-mark" class="${demoInput}" checked tabindex="-1" aria-label="mark" %>`,
      // Eva's check mark is a text glyph, so only the radio dot has a box to compare.
      { pseudo: { demo: '::before' }, props: kind === 'radio' ? BOX : [] },
    ),
  );
  return out;
}

function toggle(state, checked) {
  const attrs = checked ? ' data-checked aria-checked="true"' : ' aria-checked="false"';
  const input = `<input type="checkbox" class="toggle"${checked ? ' checked' : ''} aria-label="${state}"`;
  return [
    part(
      state,
      `<button type="button" role="switch" class="eu-switch"${attrs} %><span class="eu-switch-thumb"></span></button>`,
      `${input} %>`,
      { focus: true, press: true, props: BOX },
    ),
    part(
      `thumb-${state}`,
      `<button type="button" role="switch" class="eu-switch"${attrs} tabindex="-1"><span class="eu-switch-thumb" %></span></button>`,
      `${input} tabindex="-1" %>`,
      { pseudo: { demo: '::before' }, props: [...BOX, 'transform'] },
    ),
  ];
}

const option = (name, selected) =>
  part(
    name,
    `<div class="eu-select-item"${selected ? ' data-selected' : ''} %><span>Geofront</span></div>`,
    `<select class="select"><option${selected ? '' : ' selected'}>Other</option><option${selected ? ' selected' : ''} %>Geofront</option></select>`,
  );

const slider = (inner) => `<input type="range" class="range" value="40" style="--eva-pct: 40%" aria-label="Slider"${inner}>`;

const FORMS = [
  {
    name: 'join',
    parts: [
      ...['first', 'middle'].map((name) =>
        part(
          `item-${name}`,
          `<div style="display: flex"><button type="button" class="eu-btn" %>Day</button></div>`,
          `<div class="join">${name === 'middle' ? '<button type="button" class="btn join-item">Day</button>' : ''}<button type="button" class="btn join-item" %>Day</button><button type="button" class="btn join-item">Week</button></div>`,
          { focus: true, props: ['boxHeight'] },
        ),
      ),
      part('segments', `<div class="eu-seg" %></div>`, `<div class="eva-seg" %></div>`),
      ...['off', 'on'].map((state) =>
        part(
          `segment-${state}`,
          `<div class="eu-seg"><button type="button" role="radio" class="eu-seg-item" aria-checked="${state === 'on'}" %>Day</button><button type="button" class="eu-seg-item" tabindex="-1">Week</button></div>`,
          `<div class="eva-seg"><button type="button" role="radio" class="eva-seg-item" aria-checked="${state === 'on'}" %>Day</button><button type="button" class="eva-seg-item" tabindex="-1">Week</button></div>`,
          { focus: true, press: true, props: ['boxHeight'] },
        ),
      ),
    ],
  },
  {
    name: 'input',
    parts: [
      part('label', `<label class="eu-field-label" %>Access code</label>`, `<label class="eva-field-label" %>Access code</label>`),
      part('field', `<input class="eu-input" value="418" %>`, `<input class="input" value="418" %>`, { focus: true, props: ['boxHeight'] }),
      part('textarea', `<textarea class="eu-textarea" rows="3" %>Log</textarea>`, `<textarea class="textarea" rows="3" %>Log</textarea>`, { focus: true, props: ['boxHeight'] }),
      part('group', `<div class="eu-input-group" %><input class="eu-input" tabindex="-1"></div>`, `<div class="eva-input-group" %><input class="input" tabindex="-1"></div>`, { props: ['boxHeight'] }),
      part('grouped', `<div class="eu-input-group"><input class="eu-input" value="418" %></div>`, `<div class="eva-input-group"><input class="input" value="418" %></div>`, { focus: true }),
      part('clear', `<button type="button" class="eu-input-clear" %>CLR</button>`, `<button type="button" class="eva-input-clear" %>CLR</button>`, { focus: true }),
    ],
  },
  {
    name: 'select',
    parts: [
      part(
        'trigger',
        `<button type="button" class="eu-select-trigger" %><span>Geofront</span></button>`,
        `<select class="select" %><option>Geofront</option></select>`,
        { focus: true, press: true, props: ['boxHeight'] },
      ),
      part(
        'content',
        `<div class="eu-select-content" %><div class="eu-select-list"></div></div>`,
        `<select class="select" tabindex="-1" %><option>Geofront</option></select>`,
        {
          pseudo: { demo: '::picker(select)' },
          props: ['minWidth'],
          referenceFrom: { selector: '.eu-select-list', props: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap'] },
        },
      ),
      option('option', false),
      option('option-selected', true),
      // Eva reserves a marker column before every option's text.
      part(
        'option-mark',
        `<div class="eu-select-item" data-selected><span class="eu-select-ind" %>▶</span><span>Geofront</span></div>`,
        `<select class="select" tabindex="-1"><option selected %>Geofront</option></select>`,
        { pseudo: { demo: '::checkmark' }, props: ['width'] },
      ),
    ],
  },
  {
    name: 'checkbox',
    parts: choice('check', 'eu-check-box', // the glyph is painted in the box's text colour
    `<button type="button" class="eu-check-box" tabindex="-1"><span class="eu-check-ind" style="display: block; background: currentColor" %></span></button>`, 'checkbox'),
  },
  {
    name: 'radio',
    parts: choice('radio', 'eu-radio-btn', `<button type="button" class="eu-radio-btn" tabindex="-1"><span class="eu-radio-dot" style="display: block" %></span></button>`, 'radio'),
  },
  {
    name: 'switch',
    parts: [
      part('row', `<label class="eu-switch-row" %><span class="eu-check-label">Toggle</span><button type="button" class="eu-switch" tabindex="-1"><span class="eu-switch-thumb"></span></button></label>`, `<label class="eva-row" %><span class="eva-row-label">Toggle</span><input type="checkbox" class="toggle" tabindex="-1" aria-label="row"></label>`, { props: ['touchAction', 'boxHeight', 'webkitTapHighlightColor'] }),
      ...toggle('off', false),
      ...toggle('on', true),
    ],
  },
  {
    name: 'slider',
    parts: [
      part('control', `<div class="eu-slider-ctrl" %><div class="eu-slider-track"></div></div>`, `${slider(' %')}`, { props: ['cursor', 'boxHeight'] }),
      part('track', `<div class="eu-slider-ctrl"><div class="eu-slider-track" %></div></div>`, `${slider(' tabindex="-1" %')}`, { shadow: 'track', props: ['height', 'backgroundImage'] }),
      part('thumb', `<div class="eu-slider-thumb" tabindex="0" %></div>`, `${slider(' %')}`, { shadow: 'thumb', props: BOX, focus: true }),
    ],
  },
  {
    // Eva has no file input. The theme draws it as Eva's field (THEME-GUIDE D7),
    // so the frame is compared with that. The button has no counterpart.
    name: 'file-input',
    parts: [
      part('field', `<input class="eu-input" %>`, `<input type="file" class="file-input" aria-label="File" %>`, { focus: true, props: ['boxHeight'] }),
      part('button', null, `<input type="file" class="file-input" aria-label="File" tabindex="-1" %>`, { pseudo: { demo: '::file-selector-button' } }),
    ],
  },
  {
    // fieldset is Eva's field: a caps label over controls. The hint line has no
    // counterpart.
    name: 'fieldset',
    parts: [
      part('frame', `<div class="eu-field" %></div>`, `<fieldset class="fieldset" %></fieldset>`, { props: ['display', 'rowGap'] }),
      part('legend', `<label class="eu-field-label" %>Pilot</label>`, `<fieldset class="fieldset"><legend class="fieldset-legend" %>Pilot</legend></fieldset>`),
      part('label', `<label class="eu-field-label" %>Name</label>`, `<label class="label" %>Name</label>`),
      part('hint', null, `<p class="label" %>Third Child and later.</p>`),
    ],
  },
];

const COMPONENTS = [
  {
    name: 'button',
    parts: [
      button('primary', 'primary'),
      button('secondary', 'secondary'),
      button('nominal', 'nominal'),
      button('emergency', 'emergency'),
      button('monolith', 'monolith'),
      button('disabled', null),
    ],
  },
  {
    name: 'badge',
    parts: [
      badge('default', null, null, 'Default'),
      badge('blue', 'blue', 'badge-info', 'Blue'),
      badge('mint', 'mint', 'badge-nominal', 'Mint'),
      badge('emergency', 'emergency', 'badge-emergency', 'Emergency'),
      badge('monolith', 'monolith', 'badge-monolith', 'Monolith'),
      badge('plate', 'red-plate', 'badge-plate', 'Plate'),
    ],
  },
  ...FORMS,
];

export { COMPONENTS, THEMES };
