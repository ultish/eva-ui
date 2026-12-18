// Markup for the local style check. Each part is the reference element
// (Eva class names, reference/evangelion-react/styles) and the demo element
// (daisyUI class names). Same text on both sides. Add a component by appending
// to COMPONENTS; then run `pnpm check:styles <name> --update`.
//
// Optional part keys:
//   reference  omit it when Eva has no counterpart. The demo reading is frozen
//              and nothing is compared (listed in docs/COVERAGE.md).
//   pseudo     { reference?, demo? }: read this pseudo-element of data-part.
//   shadow     read the node with this id (or pseudo name) in the demo element's browser shadow tree.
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

// Feedback, data and navigation. Open and selected states are static markup.
// A part with no `reference` has no counterpart in the reference styles.
const div = (cls, attrs, inner = '') => `<div class="${cls}"${attrs}>${inner}</div>`;
const tag = (el, cls, text = '') => `<${el} class="${cls}" %>${text}</${el}>`;

/** One element per side, the same element name, only the class differs. */
const text = (name, el, referenceClass, demoClass, label, extra) =>
  part(name, tag(el, referenceClass, label), tag(el, demoClass, label), extra);

/** Eva's alert beside daisyUI's. Eva pads the body, daisyUI the box. */
function alert(name, variant, demoClass) {
  const v = variant ? ` data-variant="${variant}"` : '';
  const ref = (frame, jp, title, desc) =>
    `<div class="eu-alert"${v}${frame}><div class="${variant === 'emergency' ? 'eu-alert-hazard' : 'eu-alert-rail'}"></div><div class="eu-alert-body"><div class="eu-alert-head"><span class="eu-alert-jp"${jp}>警戒</span><span class="eu-alert-title"${title}>Pattern blue</span></div><p class="eu-alert-desc"${desc}>Sector 07.</p></div></div>`;
  const demo = (frame, jp, title, desc) =>
    `<div class="alert ${demoClass}"${frame}><div><div class="eva-alert-head"><span class="eva-jp"${jp}>警戒</span><span class="eva-alert-title"${title}>Pattern blue</span></div><p${desc}>Sector 07.</p></div></div>`;
  return [
    part(name, ref(' %', '', '', ''), demo(' %', '', '', ''), {
      referenceFrom: { selector: '.eu-alert-body', props: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] },
      props: ['backgroundImage', 'boxHeight'],
    }),
    part(`${name}-jp`, ref('', ' %', '', ''), demo('', ' %', '', ''), { props: ['transform'] }),
    part(`${name}-title`, ref('', '', ' %', ''), demo('', '', ' %', '')),
    part(`${name}-desc`, ref('', '', '', ' %'), demo('', '', '', ' %')),
  ];
}

/** Eva's meter track and fill beside <progress> and its value box. */
function meter(name, tone, demoClass, size) {
  const s = size ? ` data-size="${size}"` : '';
  const ref = (track, fill) =>
    `<div class="eu-progress eu-mtr" data-tone="${tone}" style="width: 320px"><div class="eu-prog-track"${s} style="box-sizing: border-box"${track}><div class="eu-prog-fill eu-mtr-fill" style="width: 60%"${fill}></div></div></div>`;
  const demo = (track) =>
    `<progress class="progress ${demoClass}" style="width: 320px" value="60" max="100" aria-label="${name}"${track}></progress>`;
  return [
    part(name, ref(' %', ''), demo(' %'), { props: ['boxHeight', 'backgroundImage'] }),
    part(`${name}-fill`, ref('', ' %'), demo(' %'), { shadow: '-webkit-progress-value', props: ['height'] }),
  ];
}

/** A dialog frame and its text. The reference dialog is fixed; hold it in flow. */
function dialog(variant) {
  const v = variant ? ` data-variant="${variant}"` : '';
  const demoVariant = variant ? ' eva-emergency' : '';
  const ref = (inner, attrs = '') => `<div class="eu-dialog"${v} style="position: static; transform: none"${attrs}>${inner}</div>`;
  const demo = (inner, attrs = '') => `<div class="modal modal-open" style="position: static"><div class="modal-box${demoVariant}"${attrs}>${inner}</div></div>`;
  const prefix = variant ? 'alert-' : '';
  const out = [
    part(`${prefix}frame`, ref('<div class="eu-dialog-inner"></div>', ' %'), demo('', ' %'), { props: ['transform'], referenceFrom: { selector: '.eu-dialog-inner', props: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] } }),
    part(`${prefix}hazard`, ref('<div class="eu-dialog-hazard" style="box-sizing: border-box" %></div>'), demo('<div class="eva-hazard" %></div>'), { props: ['backgroundImage', 'boxHeight'] }),
  ];
  if (variant) return out;
  return [
    ...out,
    part('backdrop', `<div class="eu-dialog-backdrop" style="position: static" %></div>`, `<div class="modal modal-open" style="position: static" %></div>`),
    part('jp', ref('<div class="eu-dialog-jp" %>挿入</div>'), demo('<div class="eva-dialog-jp" %>挿入</div>'), { props: ['transform'] }),
    part('title', ref('<h3 class="eu-dialog-title" %>Entry plug</h3>'), demo('<h3 %>Entry plug</h3>')),
    part('description', ref('<p class="eu-dialog-desc" %>Confirm.</p>'), demo('<p %>Confirm.</p>')),
    part('actions', ref('<div class="eu-dialog-actions" %></div>'), demo('<form class="modal-action" %></form>'), { props: ['display', 'columnGap'] }),
  ];
}

function toast(name, variant) {
  const v = variant ? ` data-variant="${variant}"` : '';
  const html = (kind, box, jp, msg, x) =>
    `<div class="${kind}-toast"${v}${box}><span class="${kind}-toast-jp"${jp}>冷却</span><span class="${kind}-toast-msg"${msg}>Coolant flood</span><button type="button" class="${kind}-toast-x"${x}>×</button></div>`;
  const both = (partName, slots, extra) => part(partName, html('eu', ...slots), html('eva', ...slots), extra);
  return [
    both(name, [' %', '', '', ''], { props: ['boxHeight'] }),
    both(`${name}-jp`, ['', ' %', '', ''], { props: ['transform'] }),
    both(`${name}-msg`, ['', '', ' %', '']),
    both(`${name}-dismiss`, ['', '', '', ' %'], { focus: true }),
  ];
}

function tab(name, selected) {
  const on = selected ? ' aria-selected="true"' : ' aria-selected="false"';
  return part(
    name,
    `<div class="eu-tabs"><div class="eu-tablist"><button type="button" role="tab" class="eu-tab"${on} %>Anatomy</button><button type="button" class="eu-tab" tabindex="-1">Core</button></div></div>`,
    `<div class="eva-tabs"><div role="tablist" class="tabs tabs-box"><button type="button" role="tab" class="tab${selected ? ' tab-active' : ''}"${on} %>Anatomy</button><button type="button" class="tab" tabindex="-1">Core</button></div></div>`,
    { focus: true, press: true, props: ['boxHeight'] },
  );
}

/** The header of one accordion row, closed or open. Focus rests on Eva's
 *  button and on daisyUI's input; data-ring names the box that shows it. */
function accordion(state) {
  const open = state === 'open';
  const ref = (item, trigger, num, jp, panel, chevron) =>
    `<div class="eu-accordion"><div class="eu-acc-item"${item}><h3 class="eu-acc-header"><button type="button" class="eu-acc-trigger" aria-expanded="${open}"${trigger}><span class="eu-acc-num"${num}>01</span><span>Field</span><span class="eu-acc-jp"${jp}>領域</span><span class="eu-acc-chevron"${chevron}>▸</span></button></h3>${open ? `<div class="eu-acc-panel"${panel}>Deploy.</div>` : ''}</div></div>`;
  const demo = (item, trigger, num, jp, panel) =>
    `<div class="eva-accordion"><div class="collapse"${item} data-ring><input type="checkbox" aria-label="${state}"${open ? ' checked' : ''} data-focus-part="${state}-trigger"><div class="collapse-title"${trigger}><span class="eva-acc-num"${num}>01</span><span>Field</span><span class="eva-jp"${jp}>領域</span></div><div class="collapse-content"${panel}>Deploy.</div></div></div>`;
  const slots = (n) => [0, 1, 2, 3, 4, 5].map((i) => (i === n ? ' %' : ''));
  const both = (name, n, extra, demoSlot = n) => part(`${state}-${name}`, ref(...slots(n)), demo(...slots(demoSlot)), extra);
  const out = [
    both('trigger', 1, { focus: true, props: ['boxHeight'] }),
    both('num', 2),
    both('jp', 3, { props: ['transform'] }),
    // Eva's chevron is a span; daisyUI draws it as the title's ::after
    both('chevron', 5, { pseudo: { demo: '::after' }, props: ['transform'] }, 1),
  ];
  if (open) out.push(both('panel', 4));
  return out;
}

const SURFACES = [
  {
    name: 'alert',
    parts: [...alert('default', null, 'alert-warning'), ...alert('nominal', 'nominal', 'alert-success'), ...alert('emergency', 'emergency', 'alert-error')],
  },
  {
    name: 'hazard',
    parts: [
      part('bar', `<div class="eu-dialog-hazard" style="box-sizing: border-box" %></div>`, `<div class="eva-hazard" %></div>`, { props: ['backgroundImage', 'boxHeight'] }),
      text('caption', 'span', 'eu-check-jp', 'eva-jp', '非常事態', { props: ['transform'] }),
    ],
  },
  {
    name: 'progress',
    parts: [
      ...meter('default', 'amber', '', null),
      ...meter('success', 'mint', 'progress-success', null),
      ...meter('error', 'red', 'progress-error', null),
      ...meter('small', 'mint', 'progress-success progress-sm', 'sm'),
      ...meter('large', 'mint', 'progress-success progress-lg', 'lg'),
    ],
  },
  {
    name: 'tooltip',
    parts: [
      part('popup', `<div class="eu-tooltip" %>Sync ratio</div>`, `<div class="tooltip tooltip-open" data-tip="Sync ratio" %></div>`, { pseudo: { demo: '::before' } }),
      part('floating', `<div class="eu-tooltip" %>Sync ratio</div>`, `<div role="tooltip" data-state="open" %>Sync ratio</div>`, { props: ['boxHeight'] }),
    ],
  },
  { name: 'toast', parts: [...toast('default', null), ...toast('mint', 'mint'), ...toast('emergency', 'emergency'), part('stack', `<div class="eu-toast-stack" %></div>`, `<div class="eva-toast-stack" %></div>`, { props: ['display', 'rowGap'] })] },
  { name: 'dialog', parts: dialog(null) },
  { name: 'alert-dialog', parts: dialog('emergency') },
  {
    name: 'popover',
    parts: [
      part('popup', `<div class="eu-popover" %></div>`, `<div class="eva-popover" role="dialog" data-state="open" %></div>`),
      text('jp', 'div', 'eu-pop-jp', 'eva-pop-jp', '搭乗', { props: ['transform'] }),
      text('title', 'h3', 'eu-pop-title', 'eva-pop-title', 'Entry plug'),
      text('description', 'p', 'eu-pop-desc', 'eva-pop-desc', 'Inserted.'),
    ],
  },
  {
    // Eva has no menu. The list is drawn as its select list.
    name: 'dropdown',
    parts: [
      part('popup', `<div class="eu-select-content" %><div class="eu-select-list"></div></div>`, `<div class="dropdown dropdown-open"><ul class="dropdown-content menu" %></ul></div>`, {
        referenceFrom: { selector: '.eu-select-list', props: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] },
      }),
      ...[false, true].map((active) =>
        part(
          active ? 'item-highlighted' : 'item',
          `<div class="eu-select-item"${active ? ' data-highlighted' : ''} %><span>Eject plug</span></div>`,
          `<div class="dropdown dropdown-open"><ul class="dropdown-content menu"><li><button type="button"${active ? ' class="menu-active"' : ''} %>Eject plug</button></li></ul></div>`,
        ),
      ),
    ],
  },
  {
    name: 'tabs',
    parts: [
      part('frame', `<div class="eu-tabs" %></div>`, `<div class="eva-tabs" %></div>`),
      part('list', `<div class="eu-tabs"><div class="eu-tablist" %></div></div>`, `<div class="eva-tabs"><div class="tabs tabs-box" %></div></div>`),
      tab('tab', false),
      tab('tab-selected', true),
      text('panel', 'div', 'eu-tabpanel', 'eva-tabpanel', 'Integrity 34%.'),
    ],
  },
  {
    name: 'accordion',
    parts: [part('frame', `<div class="eu-accordion" %></div>`, `<div class="eva-accordion" %></div>`), ...accordion('closed'), ...accordion('open')],
  },
  {
    name: 'collapsible',
    parts: [
      part('frame', `<div class="eu-collapsible" %></div>`, `<div class="collapse eva-collapsible" %></div>`),
      part('head', `<div class="eu-coll-head" %></div>`, `<div class="collapse eva-collapsible"><input type="checkbox" checked aria-label="head" tabindex="-1"><div class="collapse-title" %></div></div>`, { props: ['display', 'columnGap'] }),
      text('jp', 'div', 'eu-coll-jp', 'eva-coll-jp', '機密記録'),
      part('title', `<div class="eu-coll-title" %>Bio-metrics</div>`, `<div class="collapse eva-collapsible"><input type="checkbox" checked aria-label="title" tabindex="-1"><div class="collapse-title"><div %>Bio-metrics</div></div></div>`),
      part('panel', `<div class="eu-coll-panel" %></div>`, `<div class="collapse eva-collapsible"><input type="checkbox" checked aria-label="panel" tabindex="-1"><div class="collapse-title"></div><div class="collapse-content" %></div></div>`, { props: ['display', 'rowGap'] }),
      text('row', 'div', 'eu-kv-row', 'eva-kv-row', 'PLUG DEPTH'),
      part('value', `<div class="eu-kv-row"><strong %>STABLE</strong></div>`, `<div class="eva-kv-row"><strong %>STABLE</strong></div>`),
    ],
  },
  {
    // Eva's show cards. The plain daisyUI card has no counterpart.
    name: 'card',
    parts: [
      part('plain', null, `<div class="card" %></div>`),
      part('plain-body', null, `<div class="card"><div class="card-body" %></div></div>`),
      part('plain-title', null, `<div class="card"><h3 class="card-title" %>Unit-01</h3></div>`),
      part('episode', `<div class="eu-episode-card" style="box-sizing: border-box" %></div>`, `<article class="card eva-card-episode" %></article>`, { props: ['display', 'boxHeight'] }),
      text('kicker', 'div', 'eu-ep-kicker', 'eva-ep-kicker', 'EPISODE: 01', { props: ['transform'] }),
      text('ep-jp', 'div', 'eu-ep-jp', 'eva-ep-jp', '使徒', { props: ['transform'] }),
      text('ep-sub', 'div', 'eu-ep-sub', 'eva-ep-sub', 'ANGEL ATTACK'),
      part('monolith', `<div class="eu-monolith-card" style="box-sizing: border-box" %></div>`, `<article class="card eva-card-monolith" %></article>`, { props: ['display', 'boxHeight'] }),
      text('mono-top', 'div', 'eu-mono-top', 'eva-mono-top', 'COUNCIL'),
      text('mono-num', 'div', 'eu-mono-num', 'eva-mono-num', '01'),
      text('mono-label', 'div', 'eu-mono-label', 'eva-mono-label', 'SOUND ONLY'),
      ...['approved', 'rejected', 'deliberating'].map((vote) =>
        part(`chamber-${vote}`, `<button type="button" class="eu-chamber-card" data-vote="${vote}" %></button>`, `<button type="button" class="card eva-card-chamber" data-vote="${vote}" %></button>`, { focus: true }),
      ),
      text('chamber-code', 'span', 'eu-chamber-code', 'eva-chamber-code', 'MAGI-01'),
      text('chamber-name', 'div', 'eu-chamber-name', 'eva-chamber-name', 'MELCHIOR'),
      text('chamber-verdict', 'div', 'eu-chamber-verdict', 'eva-chamber-verdict', 'APPROVED'),
    ],
  },
  {
    name: 'table',
    parts: (() => {
      const ref = (w, th, td, last) => `<div class="eu-table-wrap"${w}><table class="eu-table"><thead><tr><th${th}>Unit</th></tr></thead><tbody><tr><td${td}>EVA-00</td></tr><tr><td${last}>EVA-01</td></tr></tbody></table></div>`;
      const demo = (w, th, td, last) => `<table class="table"${w}><thead><tr><th${th}>Unit</th></tr></thead><tbody><tr><td${td}>EVA-00</td></tr><tr><td${last}>EVA-01</td></tr></tbody></table>`;
      const slots = (n) => [0, 1, 2, 3].map((i) => (i === n ? ' %' : ''));
      return ['frame', 'head', 'cell', 'last-cell'].map((name, n) => part(name, ref(...slots(n)), demo(...slots(n)), { props: n ? ['boxHeight'] : [] }));
    })(),
  },
  // No counterpart in the reference styles: frozen, not compared.
  {
    name: 'stat',
    parts: [
      part('frame', null, `<div class="stats" %></div>`),
      ...['stat', 'stat-title', 'stat-value', 'stat-desc'].map((cls) => part(cls, null, `<div class="stats"><div class="${cls}" %>41.3%</div></div>`)),
    ],
  },
  { name: 'kbd', parts: [part('key', null, `<kbd class="kbd" %>Ctrl</kbd>`)] },
  {
    name: 'navbar',
    parts: [
      part('bar', null, `<div class="navbar" %></div>`),
      part('item', null, `<div class="navbar"><ul class="menu menu-horizontal"><li><a href="#navbar" %>Operations</a></li></ul></div>`, { focus: true }),
    ],
  },
  { name: 'link', parts: [part('link', null, `<a class="link" href="#link" %>Read the protocol</a>`, { focus: true })] },
  { name: 'divider', parts: [part('divider', null, `<div class="divider" %>OR</div>`), part('line', null, `<div class="divider" %>OR</div>`, { pseudo: { demo: '::before' }, props: ['height'] })] },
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
  ...SURFACES,
];

export { COMPONENTS, THEMES };
