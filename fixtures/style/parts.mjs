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
//   states     { target, props }: read these properties of the descendant `target` while the
//              mouse hovers the part (`hover`) and while Tab has focused it (`focused`).
//   desktopOnly  the part has no markup in the compact fixture.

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
  const mark = (html) => html?.replaceAll(' %>', ` data-part="${name}">`);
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
      part(
        'segments-four',
        `<div class="eu-seg" %>${['A', 'B', 'C', 'D'].map((x) => `<button type="button" role="radio" class="eu-seg-item" aria-checked="false" tabindex="-1">${x}</button>`).join('')}</div>`,
        `<div class="eva-seg" %>${['A', 'B', 'C', 'D'].map((x) => `<button type="button" role="radio" class="eva-seg-item" aria-checked="false" tabindex="-1">${x}</button>`).join('')}</div>`,
        { props: ['display', 'boxHeight'] },
      ),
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
    name: 'toggle-group',
    parts: [
      part('group', `<div class="eu-toggle-group" %></div>`, `<div class="eva-toggle-group" %></div>`, { props: ['display', 'flexWrap', 'justifyContent'] }),
      // buttons only hover in Eva; `.eu-toggle` has no hover rule, so hovering must change nothing
      ...['off', 'on'].map((state) => {
        const attrs = `aria-pressed="${state === 'on'}"`;
        return part(
          state,
          `<div class="eu-toggle-group"><button type="button" class="eu-toggle" ${attrs} %><span>Lock</span></button></div>`,
          `<div class="eva-toggle-group"><button type="button" class="btn" ${attrs} %><span>Lock</span></button></div>`,
          {
            focus: true,
            press: true,
            // no target: the button itself, which is what a hover rule would paint
            states: { props: ['filter', 'color', 'backgroundColor', 'borderTopColor', 'boxShadow', 'opacity', 'transform'] },
            props: ['boxHeight', 'touchAction', 'webkitTapHighlightColor', 'filter'],
          },
        );
      }),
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
      part(
        'list-four',
        `<div class="eu-tabs"><div class="eu-tablist" %>${['A', 'B', 'C', 'D'].map((x) => `<button type="button" class="eu-tab" tabindex="-1">${x}</button>`).join('')}</div></div>`,
        `<div class="eva-tabs"><div class="tabs tabs-box" %>${['A', 'B', 'C', 'D'].map((x) => `<button type="button" class="tab" tabindex="-1">${x}</button>`).join('')}</div></div>`,
        { props: ['display', 'boxHeight'] },
      ),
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

// ---- Instruments: Eva's own class names on both sides ----------------------
// The demo components use Eva's markup and class names, so one builder gives both
// sides. `build(m)` returns the markup with `m(name)` marking the part that is read.
// Every animation is paused at its first frame so a resting read is steady; the
// animation properties themselves are still read.
// Only the marked element may take Tab: the loop in check-styles has a fixed budget.
const quiet = (html) =>
  html.replace(/<button\b[^>]*>|<[^>]*tabindex="0"[^>]*>/g, (tag) => (tag.includes(' %') ? tag : tag.replace(/ tabindex="0"/, '').replace(/^<(\w+)/, '<$1 tabindex="-1"')));
const OWN = ['alert-flash', 'emergency-hex', 'emergency', 'countdown', 'connectors', 'sync-block', 'offset-strips', 'scope', 'phase-plot', 'topo-map', 'meter', 'level-bars', 'stat-tile', 'status-plate', 'hex-field', 'waveform', 'area-chart', 'bar-chart', 'line-chart', 'system-map'].map((n) => `[data-component="${n}"]`).join(', ');
// Scoped to these components, so the other oracles read what they read before.
// The page's reset: border-box, buttons inherit type. The reference page also has the
// browser's 8px body margin, which the demo's reset removes; undo it there so a width in
// cqw or % is the same on both sides.
const FIXTURE_CSS = `:is(${OWN}) *, :is(${OWN}) *::before, :is(${OWN}) *::after { animation-play-state: paused !important; box-sizing: border-box; } @layer base { :is(${OWN}) button { font: inherit; color: inherit; letter-spacing: inherit; } }`;
const PAUSE = `<style>${FIXTURE_CSS}</style>`;
const PAUSE_REFERENCE = `<style>${FIXTURE_CSS} :is(${OWN}) { margin-inline: -8px; }</style>`;
function inst(name, build, extra = {}) {
  const html = build((n) => (n === name ? ' %' : ''));
  return part(name, PAUSE_REFERENCE + quiet(html), PAUSE + quiet(html), extra);
}
const ANIM = ['animationName', 'animationDuration', 'animationTimingFunction', 'animationIterationCount', 'animationDelay', 'animationFillMode', 'animationDirection'];
const POS = ['position', 'inset', 'zIndex', 'overflow', 'pointerEvents'];
const FLEX = ['display', 'alignItems', 'justifyContent', 'flexDirection'];
const AF_VARS = '--af-scroll: 12s; --af-blink: 0.5s;';

// one contained 320x180 card per variant
const af = (variant, inner, attrs = '') => (m) =>
  `<div style="position: relative; width: 320px; height: 180px"><div class="eu-af" data-variant="${variant}" data-contained="" style="${AF_VARS}"${attrs}${m('root')}>${inner(m)}</div></div>`;
const afEmergency = (m) =>
  `<div class="eu-af-row"${m('row')}><div class="eu-af-chev eu-af-blinker" data-dir="up"${m('chev')}></div><div class="eu-af-plates"${m('plates')}><span class="eu-af-plate"${m('plate')}>非常</span></div></div><div class="eu-af-band"${m('band')}><div class="eu-af-track"${m('track')}><span class="eu-af-word"${m('word')}>KESTREL</span></div></div><div class="eu-af-row"><div class="eu-af-chev eu-af-blinker" data-dir="down"${m('chev-down')}></div></div>`;
const afDanger = (m) =>
  `<span class="eu-af-tag eu-af-blinker" data-corner="tl"${m('tag')}>CORE</span><div class="eu-af-plates eu-af-plates-solo" data-side="top"${m('plates-solo')}><span class="eu-af-plate"${m('plate')}>過熱</span></div><div class="eu-af-band"${m('band')}><div class="eu-af-blinker"${m('blinker')}><div class="eu-af-track"${m('track')}><span class="eu-af-word"${m('word')}>OVERHEAT</span></div></div></div><div class="eu-af-plates eu-af-plates-solo" data-side="bottom"><span class="eu-af-plate">過熱</span></div><span class="eu-af-tag eu-af-blinker" data-corner="br"${m('tag-br')}>CORE</span>`;
const afAlert = (m) =>
  `<div class="eu-af-tape"${m('tape')}><span class="eu-af-diamond"${m('diamond')}></span></div><div class="eu-af-band"${m('band')}><div class="eu-af-fader"${m('fader')}><div class="eu-af-track"${m('track')}><span class="eu-af-word"${m('word')}>LOCKDOWN</span></div></div><div class="eu-af-caution" aria-hidden="true"${m('caution')}><div class="eu-af-caution-bar"${m('caution-bar')}></div><div class="eu-af-caution-tag"${m('caution-tag')}>SECTOR 7</div><div class="eu-af-caution-bar"></div></div></div><div class="eu-af-tape"${m('tape-last')}></div>`;
const AF_BOX = [...POS, 'containerType', 'display', 'gridTemplateRows', 'userSelect', 'backgroundColor', 'boxHeight'];
const AF_PART = [...ANIM, 'display', 'position', 'width'];
const afPart = (name, variant, inner, props = AF_PART, extra = {}) => inst(name, af(variant, inner), { props, ...extra });

const ALERT_FLASH = {
  name: 'alert-flash',
  parts: [
    ...['emergency', 'danger', 'alert'].map((v) =>
      inst(`card-${v}`, (m) => af(v, v === 'emergency' ? afEmergency : v === 'danger' ? afDanger : afAlert, '')((n) => (n === 'root' ? m(`card-${v}`) : '')), { props: AF_BOX }),
    ),
    afPart('row', 'emergency', afEmergency, [...FLEX, ...POS]),
    afPart('chev', 'emergency', afEmergency, [...ANIM, ...POS, 'backgroundColor', 'maskImage', 'maskSize', 'maskPosition', 'maskRepeat', 'transform']),
    afPart('chev-down', 'emergency', afEmergency, ['transform', 'backgroundColor']),
    afPart('plates', 'emergency', afEmergency, [...ANIM, 'display', 'position', 'columnGap', 'whiteSpace']),
    afPart('plate', 'emergency', afEmergency, ['display', 'flexGrow', 'flexShrink', 'boxHeight', 'backgroundColor', 'width']),
    afPart('band', 'emergency', afEmergency, [...FLEX, ...POS, 'backgroundColor', 'boxHeight']),
    afPart('track', 'emergency', afEmergency, [...ANIM, 'display', 'width', 'whiteSpace']),
    afPart('word', 'emergency', afEmergency, ['paddingRight', 'transform', 'transformOrigin', 'width']),
    afPart('tag', 'danger', afDanger, [...ANIM, 'position', 'inset', 'boxHeight', 'width']),
    afPart('tag-br', 'danger', afDanger, ['position', 'inset']),
    afPart('plates-solo', 'danger', (m) => afDanger(m), ['display', 'alignSelf', 'justifyContent', 'paddingBottom', 'paddingTop'], {}),
    afPart('blinker', 'danger', afDanger, ANIM),
    afPart('tape', 'alert', afAlert, ['position', 'gridRow', 'overflow', 'boxHeight']),
    afPart('tape-last', 'alert', afAlert, ['gridRow']),
    afPart('diamond', 'alert', afAlert, ['position', 'inset', 'width', 'height', 'transform', 'boxShadow', 'backgroundColor']),
    afPart('fader', 'alert', afAlert, ANIM),
    afPart('caution', 'alert', afAlert, [...ANIM, ...FLEX, 'position', 'inset', 'rowGap', 'opacity']),
    afPart('caution-bar', 'alert', afAlert, ['width', 'height', 'clipPath', 'backgroundColor']),
    afPart('caution-tag', 'alert', afAlert, ['color']),
    ...['emergency', 'danger', 'alert'].map((v) =>
      inst(`word-${v}`, (m) => af(v, v === 'emergency' ? afEmergency : v === 'danger' ? afDanger : afAlert)((n) => (n === 'root' ? '' : n === 'word' ? m(`word-${v}`) : '')), { props: ['paddingRight', 'width'] }),
    ),
    ...['emergency', 'danger'].map((v) =>
      inst(`plate-${v}`, (m) => af(v, v === 'emergency' ? afEmergency : afDanger)((n) => (n === 'root' ? '' : n === 'plate' ? m(`plate-${v}`) : '')), { props: ['boxHeight', 'width'] }),
    ),
    inst('stage', (m) => `<div style="position: relative; width: 320px; aspect-ratio: 16 / 9; overflow: hidden"${m('stage')}></div>`, { props: ['position', 'aspectRatio', 'overflow', 'width'] }),
  ],
};

// ---- Emergency Hex
const hexSvg = (m, attrs = '', inner = '') =>
  `<svg class="eu-hex"${attrs} width="96" height="83" viewBox="0 0 200 173.2"${m('root')}><polygon class="eu-hex-plate" points="50,0 150,0 200,86.6 150,173.2 50,173.2 0,86.6"${m('plate')}></polygon><polygon class="eu-hex-mark" points="100,20 130,60 70,60"${m('mark')}></polygon><polygon class="eu-hex-mark" points="100,153 130,113 70,113"></polygon><text class="eu-hex-word" x="100" y="86.6" text-anchor="middle" dominant-baseline="central"${m('word')}>EMERGENCY</text><polygon class="eu-hex-grain" points="50,0 150,0 200,86.6 150,173.2 50,173.2 0,86.6" style="--hex-grain: 0.18"${m('grain')}></polygon>${inner}</svg>`;
const HEX_ROOT = ['display', 'overflow', 'width', 'height'];
const hexPart = (name, attrs, props, pick = 'root') =>
  inst(name, (m) => hexSvg((n) => (n === pick ? m(name) : ''), attrs), { props });
const HEX_PAINT = ['fill', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'mixBlendMode', 'opacity', 'pointerEvents', ...ANIM, 'filter', 'transform'];
const EMERGENCY_HEX = {
  name: 'emergency-hex',
  parts: [
    ...['red', 'amber', 'grey'].map((t) => hexPart(`root-${t}`, ` data-tone="${t}"`, HEX_ROOT)),
    hexPart('root-lit', ' data-lit=""', HEX_ROOT),
    ...['red', 'amber', 'grey'].flatMap((t) =>
      ['plate', 'mark', 'word', 'grain'].map((piece) => hexPart(`${piece}-${t}`, ` data-tone="${t}"`, HEX_PAINT, piece)),
    ),
    ...['plate', 'mark', 'word'].map((piece) => hexPart(`${piece}-lit`, ' data-lit=""', HEX_PAINT, piece)),
    hexPart('plate-ignite', ' data-ignite=""', HEX_PAINT, 'plate'),
    hexPart('grain-lit', ' data-lit=""', HEX_PAINT, 'grain'),
    inst('cluster', (m) => `<div class="eu-hex-cluster"${m('cluster')}></div>`, { props: ['position', 'aspectRatio', 'maxWidth', 'width'] }),
    inst('cluster-hex', (m) => `<div class="eu-hex-cluster">${hexSvg((n) => (n === 'root' ? m('cluster-hex') : ''), '')}</div>`, { props: ['position', 'width', 'height', 'display'] }),
    inst('row', (m) => `<div class="eu-hex-row"${m('row')}></div>`, { props: [...FLEX, 'flexWrap', 'columnGap', 'rowGap'] }),
  ],
};

// ---- Emergency takeover (opened, static)
const EMG_PROPS = {
  dialog: [...POS, 'width', 'height', 'maxWidth', 'maxHeight', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'color', 'display', 'backgroundColor', 'borderTopWidth'],
  wall: ['position', 'inset', 'display', 'backgroundColor', 'overflow', 'animationName'],
  tile: ['position', 'display', 'animationName', 'transform', 'backgroundColor'],
  crt: ['position', 'inset', 'pointerEvents', 'backgroundImage', 'mixBlendMode', 'opacity'],
  dock: [...POS, 'display', 'flexDirection', 'rowGap', 'backgroundColor', 'boxHeight', 'width', ...ANIM, 'transform', 'borderTopWidth', 'borderTopColor'],
  head: [...FLEX, 'columnGap', 'flexWrap'],
  jp: ['transform', 'transformOrigin', 'fontFamily'],
  title: ['textTransform', 'textShadow'],
  code: ['borderTopWidth', 'display'],
  msg: ['maxWidth', 'marginTop', 'marginBottom'],
};
const emgDoc = (m, wallAttr = '', btn = 'eu-btn') =>
  `<dialog class="eu-emg" open${m('dialog')}><div class="eu-emg-wall" data-pulse="breathe" data-settled=""${wallAttr}${m('wall')}><div class="eu-emg-tile" style="left: 10px; top: 10px; width: 80px; height: 70px"${m('tile')}></div></div><div class="eu-emg-crt" aria-hidden="true"${m('crt')}></div><div class="eu-emg-dock"${m('dock')}><div class="eu-emg-head"${m('head')}><span class="eu-emg-jp"${m('jp')}>非常事態</span><h2 class="eu-emg-title"${m('title')}>EMERGENCY</h2><span class="eu-emg-code"${m('code')}>CODE 601</span></div><p class="eu-emg-msg"${m('msg')}>Intruder in the Geofront.</p><button type="button" class="${btn} eu-emg-ack"${m('ack')}>ACKNOWLEDGE</button></div></dialog>`;
function emgPart(name, props, extra = {}) {
  const html = (btn, lead) => lead + quiet(emgDoc((n) => (n === name ? ' %' : ''), '', btn).replace('eu-emg-ack"', btn === 'eu-btn' ? 'eu-emg-ack" data-variant="emergency"' : 'eu-emg-ack"'));
  return part(name, html('eu-btn', PAUSE_REFERENCE), html('btn btn-emergency', PAUSE), { props, ...extra });
}
const EMERGENCY = {
  name: 'emergency',
  parts: [
    ...Object.entries(EMG_PROPS).map(([name, props]) => emgPart(name, props)),
    ...['breathe', 'blink', 'strobe'].map((pulse) =>
      inst(`wall-${pulse}`, (m) => `<dialog class="eu-emg" open><div class="eu-emg-wall" data-pulse="${pulse}"${m(`wall-${pulse}`)}></div></dialog>`, { props: ['animationName', 'animationDuration', 'animationTimingFunction', 'animationIterationCount', 'opacity', 'backgroundColor', 'filter'] }),
    ),
    inst('wall-unsettled', (m) => `<dialog class="eu-emg" open><div class="eu-emg-wall"${m('wall-unsettled')}></div></dialog>`, { props: ['backgroundColor', 'animationName'] }),
    emgPart('ack', ['display', 'marginTop', 'alignSelf', 'boxHeight'], { focus: true }),
  ],
};


// ---- Countdown
const cdSvg = (m) =>
  `<svg class="eu-cd-svg" viewBox="0 0 338 104"${m('svg')}><g><polygon points="8,2 48,2 40,14 16,14" class="eu-7seg-on"${m('seg-on')}></polygon><polygon points="51,5 54,10 54,46 47,49 41,42 42,16" class="eu-7seg-off"${m('seg-off')}></polygon></g></svg>`;
const cdDoc = (power) => (m) =>
  `<div class="eu-countdown-chassis" data-power="${power}"${m('chassis')}><div class="eu-cd-beam-top"${m('beam')}></div><div class="eu-cd-grid"${m('grid')}><div class="eu-cd-left"${m('left')}><div class="eu-cd-head"${m('head')}><span class="eu-cd-jp"${m('jp')}>活動限界まで</span><span class="eu-cd-en"${m('en')}>ACTIVE TIME REMAINING</span></div>${cdSvg(m)}<div class="eu-cd-lamps" role="radiogroup"${m('lamps')}><button type="button" class="eu-cd-lamp" role="radio" aria-checked="false"${m('lamp')}><span>0.5</span><i class="eu-cd-lamp-bar"${m('lamp-bar')}></i></button><button type="button" class="eu-cd-lamp" role="radio" aria-checked="true"${m('lamp-on')}><span>1</span><i class="eu-cd-lamp-bar"${m('lamp-bar-on')}></i></button></div></div><div class="eu-cd-right"${m('right')}><button type="button" class="eu-cd-power-box" data-lit="true"${m('power-lit')}><span${m('power-text')}><strong${m('power-jp')}>内部</strong><small${m('power-en')}>INTERNAL</small></span><i class="eu-cd-stripes"${m('stripes-lit')}></i></button><div class="eu-cd-mid-plate"${m('plate')}><strong${m('plate-jp')}>主電源供給システム</strong><small${m('plate-en')}>MAIN ENERGY SUPPLY SYSTEM</small></div><button type="button" class="eu-cd-power-box" data-lit="false"${m('power')}><span><strong>外部</strong><small>EXTERNAL</small></span><i class="eu-cd-stripes"${m('stripes')}></i></button></div></div></div>`;
const CD_TEXT = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing'];
const cdPart = (name, props, extra = {}, power = 'internal') => inst(name, (m) => cdDoc(power)((n) => (n === name.replace(/-external$/, '') ? ' %' : '')), { props, ...extra });
const COUNTDOWN = {
  name: 'countdown',
  parts: [
    cdPart('chassis', ['maxWidth', 'width', 'backgroundColor', 'borderTopWidth', 'borderTopColor']),
    cdPart('chassis-external', ['borderTopColor', 'backgroundColor'], {}, 'external'),
    cdPart('beam', ['height', 'backgroundImage', 'opacity']),
    cdPart('beam-external', ['backgroundImage'], {}, 'external'),
    cdPart('grid', ['display', 'gridTemplateColumns', 'columnGap', 'rowGap']),
    cdPart('left', ['display', 'flexDirection', 'rowGap']),
    cdPart('head', ['display', 'alignItems', 'columnGap', 'color']),
    cdPart('jp', ['transform', 'transformOrigin']),
    cdPart('en', []),
    cdPart('svg', ['width', 'height']),
    cdPart('seg-on', ['fill']),
    cdPart('seg-off', ['fill']),
    cdPart('seg-on-external', ['fill'], {}, 'external'),
    cdPart('lamps', ['display', 'gridTemplateColumns', 'columnGap', 'rowGap', 'backgroundImage', 'borderTopWidth', 'borderTopColor']),
    cdPart('lamp', ['display', 'flexDirection', 'alignItems', 'rowGap', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'boxHeight'], { focus: true, press: true }),
    cdPart('lamp-on', ['color', 'backgroundColor', 'borderTopColor', 'boxHeight', 'borderTopWidth'], { focus: true }),
    cdPart('lamp-bar', ['width', 'height', 'backgroundColor']),
    cdPart('lamp-bar-on', ['backgroundColor']),
    cdPart('right', ['display', 'gridTemplateRows', 'alignItems', 'rowGap']),
    cdPart('power-lit', ['display', 'gridTemplateColumns', 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'textAlign', 'overflow', 'boxHeight'], { focus: true, press: true }),
    cdPart('power', ['borderTopColor', 'borderTopWidth', 'boxHeight'], { focus: true }),
    cdPart('power-text', ['display', 'flexDirection', 'justifyContent', 'rowGap']),
    cdPart('power-jp', ['lineHeight']),
    cdPart('power-en', []),
    cdPart('stripes-lit', ['backgroundImage']),
    cdPart('stripes', []),
    cdPart('plate', ['display', 'flexDirection', 'borderTopWidth', 'borderTopColor']),
    cdPart('plate-jp', []),
    cdPart('plate-en', []),
    cdPart('power-lit-external', ['borderTopColor', 'color'], {}, 'external'),
  ],
};

// ---- Connectors
const cbBar = (m, extra = '', engaged = true, name = 'bar') =>
  `<button type="button" class="eu-cb-bar" data-slope="rise" data-engaged="${engaged}"${extra} style="left: 20cqw; top: 15cqw; transform: skewY(-10deg)"${m(name)}>${''}<i class="eu-cb-tab"${m(name + '-tab')}></i></button>`;
const cbDoc = (variant = 'bars', phase = 'done') => (m) =>
  `<div class="eu-cb-wrap" role="group" tabindex="0"${m('wrap')}><div class="eu-cb-track"${m('track')}><div class="eu-cb" data-phase="${phase}" data-variant="${variant}" style="--cb-delay: 200ms"${m('root')}><div class="eu-cb-wall"${m('wall')}><svg class="eu-cb-wiring" viewBox="0 0 1060 520" aria-hidden="true"${m('wiring')}><path class="eu-cb-trace" d="M0 100 L400 100"${m('trace')}></path><path class="eu-cb-trace" data-tone="red" d="M0 200 L400 200"${m('trace-red')}></path><rect class="eu-cb-node" x="100" y="100" width="5" height="5"${m('node')}></rect></svg><span class="eu-cb-tx" data-kind="cap" style="left: 10cqw; top: 5cqw"${m('tx')}>CAPTION</span><span class="eu-cb-tx" data-kind="num" data-align="r" style="left: 30cqw; top: 5cqw"${m('tx-num')}>07</span><span class="eu-cb-tx" data-kind="note" data-align="c" style="left: 50cqw; top: 5cqw"${m('tx-note')}>note</span><span class="eu-cb-tx" data-kind="vert" style="left: 60cqw; top: 5cqw"${m('tx-vert')}>vertical</span>${variant === 'coupling' ? cbCoupling(m) : cbBar(m, '', true, 'bar') + cbBar(m, '', false, 'bar-off').replace('left: 20cqw', 'left: 40cqw')}<div class="eu-cb-plate" style="left: 30cqw; top: 30cqw; transform: skewY(-10deg)"${m('plate')}><i class="eu-cb-hz"${m('hz')}></i><span${m('plate-text')}>BORDER-LINE</span><i class="eu-cb-hz"></i></div></div></div></div></div>`;
const cbCoupling = (m) =>
  `<button type="button" class="eu-cb-bar" data-slope="rise" data-engaged="true" style="left: 20cqw; top: 15cqw; transform: skewY(-10deg)"${m('c-bar')}><i class="eu-cb-half" data-side="plug"${m('half-plug')}><i class="eu-cb-tab"${m('half-tab')}></i></i><i class="eu-cb-half" data-side="socket"${m('half-socket')}></i><i class="eu-cb-latch"${m('latch')}></i></button><button type="button" class="eu-cb-bar" data-slope="rise" data-engaged="false" style="left: 40cqw; top: 15cqw; transform: skewY(-10deg)"${m('c-bar-off')}><i class="eu-cb-half" data-side="plug"${m('half-plug-off')}></i><i class="eu-cb-half" data-side="socket"></i><i class="eu-cb-latch"></i></button>`;
const CB_TX = ['position', 'whiteSpace', 'pointerEvents', 'transform', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'color', 'opacity'];
const cbPart = (name, props, extra = {}, doc = cbDoc(), target = name) => inst(name, (m) => doc((n) => (n === target ? ' %' : '')), { props, ...extra });
const cbCouple = (name, props, extra = {}, phase = 'done') => cbPart(name, props, extra, cbDoc('coupling', phase));
const CB_BAR = ['position', 'width', 'height', 'backgroundColor', 'boxShadow', 'transform', 'transformOrigin', 'cursor', 'appearance', 'borderTopWidth', ...ANIM, 'filter'];
const CONNECTORS = {
  name: 'connectors',
  parts: [
    cbPart('wrap', ['width', 'overflowX', 'overflowY', 'overscrollBehaviorX', 'scrollbarWidth', 'scrollbarColor', 'backgroundColor', 'cursor'], { focus: true }),
    cbPart('track', ['width']),
    cbPart('root', ['position', 'width', 'aspectRatio', 'overflow', 'containerType', 'userSelect', 'height']),
    cbPart('wall', ['position', 'width', 'height', 'inset']),
    cbPart('wiring', ['position', 'inset', 'width', 'height', 'overflow']),
    cbPart('trace', ['fill', 'stroke', 'strokeWidth', 'opacity']),
    cbPart('trace-red', ['stroke', 'strokeWidth', 'opacity']),
    cbPart('node', ['fill', 'opacity']),
    cbPart('tx', CB_TX),
    cbPart('tx-num', CB_TX),
    cbPart('tx-note', CB_TX),
    cbPart('tx-vert', [...CB_TX, 'transformOrigin']),
    cbPart('bar', CB_BAR, { focus: true }),
    cbPart('bar-off', ['backgroundColor', 'boxShadow', 'cursor']),
    cbPart('bar-tab', ['position', 'width', 'height', 'backgroundColor', 'boxShadow', 'borderTopWidth', 'borderRadius', 'pointerEvents', 'zIndex', 'backgroundImage']),
    cbPart('bar-before', ['content', 'position', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'pointerEvents'], { pseudo: { reference: '::before', demo: '::before' } }, cbDoc(), 'bar'),
    cbPart('plate', ['position', 'display', 'alignItems', 'width', 'height', 'backgroundColor', 'transformOrigin', 'pointerEvents', 'marginTop', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'overflow']),
    cbPart('plate-text', ['display', 'whiteSpace', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']),
    cbPart('hz', ['flexGrow', 'flexShrink', 'backgroundImage']),
    cbCouple('c-bar', [...CB_BAR, 'transition'], { focus: true }),
    cbCouple('half-plug', ['position', 'width', 'backgroundColor', 'boxShadow', 'transform', 'transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'pointerEvents', 'borderTopWidth', 'borderRadius']),
    cbCouple('half-socket', ['position', 'width', 'zIndex', 'backgroundColor', 'transform', 'borderRadius']),
    cbCouple('half-plug-off', ['transform', 'backgroundColor']),
    cbCouple('half-tab', ['left']),
    cbCouple('latch', ['position', 'left', 'top', 'zIndex', 'width', 'height', 'backgroundColor', 'opacity', 'pointerEvents']),
    cbCouple('c-bar-off', ['backgroundColor', 'boxShadow']),
  ],
};

// ---- Sync Block and Offset Strips
const SYNC_BOX = [...BOX, 'boxHeight', 'display'];
const SYNC_TEXT = ['fontStyle', 'fontVariantNumeric'];
const SYNC_BOTTOM = ['borderBottomColor', 'borderBottomWidth', 'borderBottomStyle'];
const SYNC_LEFT = ['borderLeftColor', 'borderLeftWidth', 'borderLeftStyle'];
const SYNC_STROKE = ['stroke', 'strokeWidth', 'fill'];
const SYNC_TEXT_PAINT = ['fill', ...SYNC_TEXT];
const SYNC_STATES = [
  { state: 'lock', tone: 'ok', label: 'IN PHASE', tag: 'LOCK', jp: '同期', value: '+4.0°' },
  { state: 'drift', tone: 'warn', label: 'PHASE DRIFT', tag: 'DRIFT', jp: '位相偏差', value: '+20.0°' },
  { state: 'out', tone: 'alert', label: 'OUT OF PHASE', tag: 'OUT OF PHASE', jp: '位相逸脱', value: '+45.0°' },
];

const markSync = (...parts) => ` data-part="${parts.join(' ')}"`;

function syncSpecimens(build, compactLayouts) {
  return Object.fromEntries(['reference', 'demo'].map((side) => {
    const desktop = `<template data-style-viewport="1440">${build(null, side + '-wide')}</template>`;
    const compact = compactLayouts.map(([themes, width]) =>
      `<template data-style-viewport="390" data-style-themes="${themes}">${build(width, side + '-' + width)}</template>`,
    ).join('');
    const pause = side === 'reference' ? PAUSE_REFERENCE : PAUSE;
    return [side, `${pause}<div data-style-layout>${desktop}${compact}<div data-style-output></div></div>`];
  }));
}

function strips(m, compactWidth, id, nested = false) {
  const compact = compactWidth !== null;
  const w = compactWidth ?? 1000;
  const x0 = compact ? 58 : 98;
  const tagX = w - (compact ? 58 : 174);
  const valueX = tagX - (compact ? 8 : 14);
  const x1 = valueX - (compact ? 58 : 76);
  return `<svg role="img" class="eu-sync-svg eu-sync-part eu-sync-strips${nested ? ' eu-sync-plots-wide' : ''}" data-state="out" viewBox="0 0 ${w} 188"${compact ? ' data-compact' : ''}${m('strips')}>
    <defs>
      ${SYNC_STATES.map(({ state }, i) => {
        const y = 24 + i * 46;
        return `<clipPath id="${id}-${state}-in"><rect x="${x0}" y="${y + 12}" width="${x1 - x0}" height="12"></rect></clipPath>
          <clipPath id="${id}-${state}-out"><path d="M${x0} ${y - 2}H${x1}V${y + 12}H${x0}Z M${x0} ${y + 24}H${x1}V${y + 38}H${x0}Z"></path></clipPath>`;
      }).join('')}
    </defs>
    <text class="eu-sync-cap" x="0" y="12"${m('caption')}>OFFSET HISTORY${compact ? '' : ` <tspan class="eu-sync-cap-jp"${m('caption-jp')}>位相偏差履歴</tspan>`}</text>
    <text class="eu-sync-unit" x="${x1}" y="12" text-anchor="end"${m('unit')}>±90° · LAST 12 s</text>
    ${SYNC_STATES.map(({ state, tag, jp, value }, i) => {
      const y = 24 + i * 46;
      const first = i === 0 ? m : () => '';
      return `<g class="eu-sync-row" data-state="${state}"${m('row-' + state)}>
        <text class="eu-sync-lbl" y="${y + 22}"${m('label-' + state)}>LINK ${i + 1}</text>
        <rect class="eu-sync-strip" x="${x0}" y="${y}" width="${x1 - x0}" height="36"${m('strip-' + state)}></rect>
        <rect class="eu-sync-band" x="${x0}" y="${y + 12}" width="${x1 - x0}" height="12"${first('band')}></rect>
        <line class="eu-sync-zero" x1="${x0}" x2="${x1}" y1="${y + 18}" y2="${y + 18}"${first('zero')}></line>
        <line class="eu-sync-edge" x1="${x0}" x2="${x1}" y1="${y + 12}" y2="${y + 12}"${first('edge')}></line>
        <line class="eu-sync-edge" x1="${x0}" x2="${x1}" y1="${y + 24}" y2="${y + 24}"${first('edge-bottom')}></line>
        <path class="eu-sync-hist" data-sync-hist-in clip-path="url(#${id}-${state}-in)" d="M${x0} ${y + 32} L${x1} ${y + 9}"${first('history')}></path>
        <path class="eu-sync-hist" data-out data-sync-hist-out clip-path="url(#${id}-${state}-out)" d="M${x0} ${y + 32} L${x1} ${y + 9}"${first('history-out')}></path>
        <line class="eu-sync-now" x1="${x1}" x2="${x1}" y1="${y - 2}" y2="${y + 38}"${first('now')}></line>
        <text class="eu-sync-val" x="${valueX}" y="${y + 23}" text-anchor="end"${m('value-' + state)}>${value}</text>
        <g class="eu-sync-tag"${m('tag-' + state)}>
          <rect x="${tagX}" y="${y + 1}" width="${w - tagX - 1}" height="34"${m('tag-frame-' + state)}></rect>
          <text x="${tagX + (compact ? 7 : 10)}" y="${y + 22}"${m('tag-text-' + state)}>${compact && state === 'out' ? 'OUT' : tag}${compact ? '' : ` <tspan class="eu-sync-tag-jp"${m('tag-jp-' + state)}>${jp}</tspan>`}</text>
        </g>
      </g>`;
    }).join('')}
    ${(compact ? [0, 6, 12] : [0, 3, 6, 9, 12]).map((seconds) => {
      const x = x1 - (seconds / 12) * (x1 - x0);
      const isNow = seconds === 0;
      const anchor = isNow ? 'end' : seconds === 12 ? 'start' : 'middle';
      return `<g>
        <line class="eu-sync-tick" x1="${x}" x2="${x}" y1="156" y2="161"${isNow ? m('tick-now') : seconds === 12 ? m('tick') : ''}></line>
        <text class="eu-sync-num" x="${x}" y="174" text-anchor="${anchor}"${isNow ? ' data-zero' + m('time-now') : seconds === 12 ? m('time') : ''}>${isNow ? 'NOW' : `−${seconds} s`}</text>
      </g>`;
    }).join('')}
  </svg>`;
}

function syncBlock({ state, tone, label, jp, value }, compactWidth, id) {
  const m = state === 'lock' ? markSync : () => '';
  const readout = (name, key) => {
    const part = name + '-' + key;
    const statePart = key === 'offset' && (name === 'tile' || name === 'reading');
    if (state === 'out') return statePart ? markSync(part, part + '-out') : markSync(part);
    return statePart ? markSync(part + '-' + state) : '';
  };
  const offsetMs = Number(value.slice(0, -1)) * 1000 / 360;
  return `<div class="eu-sync" data-state="${state}" style="max-width: min(716px, calc(100vw - 48px))"${m('block')}>
    <div class="eu-sync-head"${m('head')}>
      <div class="eu-sync-title"${m('title')}><span class="eu-sync-title-en"${m('title-en')}>SYNCHRONIZATION</span><span class="eu-sync-title-jp"${m('title-jp')}>同期</span></div>
      <div class="eu-sync-source"${m('source')}><span${m('source-name')}>KESTREL-04 · PHASE MONITOR</span><span class="eu-sync-meta"${m('meta')}>3 CH · REF 1.00 Hz · LIMIT ±30°</span></div>
      <div class="eu-sync-part eu-sync-plate" data-tone="${tone}"${markSync('plate-' + state)}>${label} <i${m('plate-jp')}>${jp}</i></div>
    </div>
    <div class="eu-sync-readouts"${m('readouts')}>
      ${[
        ['ratio', 'default', 'SYNC RATIO', '同期率', '90.0', '%', 'MEAN COS Δφ'],
        ['offset', state === 'lock' ? 'default' : tone, 'WORST OFFSET', '最大偏差', value.slice(0, -1), '°', `+${offsetMs.toFixed(1)} ms · LINK 3`],
        ['drift', 'default', 'DRIFT RATE', '偏差速度', '0.0', '°/s', 'LINK 1'],
        ['out', state === 'out' ? 'alert' : 'default', 'OUT OF PHASE', '逸脱', '1/3', '', 'LIMIT ±30°'],
      ].map(([key, tileTone, name, kanji, number, unit, caption]) => `<div class="eu-sync-ro eu-sync-part" data-tone="${tileTone}"${readout('tile', key)}>
        <span class="eu-sync-ro-k"${readout('key', key)}>${name}<i${readout('key-jp', key)}>${kanji}</i></span>
        <span class="eu-sync-ro-v"${readout('reading', key)}><b${readout('number', key)}>${number}</b>${unit ? `<small${readout('unit', key)}>${unit}</small>` : ''}</span>
        <span class="eu-sync-ro-sub"${readout('note', key)}>${caption}</span>
      </div>`).join('')}
    </div>
    <div class="eu-sync-scroll"${m('scroll')}>
      <div class="eu-sync-plots" data-plot data-scope${m('plots')}>
        <svg class="eu-sync-svg eu-sync-part eu-sync-phase" viewBox="0 0 470 266"${m('phase')}></svg>
        <svg class="eu-sync-svg eu-sync-part eu-sync-scope" viewBox="0 0 480 266"${m('scope')}></svg>
        ${strips((part) => part === 'strips' ? m(part) : '', compactWidth, id, true)}
      </div>
    </div>
  </div>`;
}

const SYNC_BLOCK = {
  name: 'sync-block',
  specimens: syncSpecimens(
    (width, id) => SYNC_STATES.map((variant) => syncBlock(variant, width, `sync-block-${id}-${variant.state}`)).join(''),
    [['amber', 314], ['modern mono', 310]],
  ),
  parts: [
    ...Object.entries({
      block: [...SYNC_BOX, 'borderTopStyle', 'flexDirection'],
      head: [...SYNC_BOX, ...SYNC_BOTTOM, 'alignItems', 'flexWrap'],
      title: [...SYNC_BOX, 'borderTopStyle', 'alignItems'],
      'title-en': SYNC_TEXT, 'title-jp': SYNC_TEXT,
      source: [...SYNC_BOX, 'flexDirection', 'minWidth'],
      'source-name': SYNC_TEXT, meta: SYNC_TEXT,
      'plate-jp': [...SYNC_TEXT, 'marginLeft'],
      readouts: [...SYNC_BOX, ...SYNC_BOTTOM, 'gridTemplateColumns'],
      scroll: [...SYNC_BOX, 'overflowX', 'overflowY'],
      plots: [...SYNC_BOX, 'gridTemplateColumns', 'minWidth'],
      phase: [...BOX, 'gridColumn'],
      scope: [...BOX, 'gridColumn'],
      strips: [...BOX, 'gridColumn', 'display', 'overflow', 'attr.viewBox', 'attr.data-compact'],
    }).map(([part, props]) => ({ part, props })),
    ...SYNC_STATES.flatMap(({ state }) => [
      { part: 'plate-' + state, props: [...SYNC_BOX, 'marginLeft', 'attr.data-tone'] },
      { part: 'tile-offset-' + state, props: [...SYNC_BOX, 'attr.data-tone'] },
      { part: 'reading-offset-' + state, props: [...SYNC_BOX, ...SYNC_TEXT, 'alignItems'] },
    ]),
    ...['ratio', 'offset', 'drift', 'out'].flatMap((key) =>
      Object.entries({
        tile: [...SYNC_BOX, ...SYNC_LEFT, ...SYNC_BOTTOM, 'borderTopStyle', 'flexDirection', 'minWidth'],
        key: SYNC_TEXT,
        'key-jp': [...SYNC_TEXT, 'marginLeft', 'display'],
        reading: [...SYNC_BOX, ...SYNC_TEXT, 'alignItems'],
        number: SYNC_TEXT,
        ...(key === 'out' ? {} : { unit: SYNC_TEXT }),
        note: [...SYNC_TEXT, 'overflow', 'textOverflow'],
      }).map(([name, props]) => ({ part: name + '-' + key, props })),
    ),
  ],
};

const OFFSET_STRIPS = {
  name: 'offset-strips',
  specimens: syncSpecimens(
    (width, id) => `<div style="max-width: min(716px, calc(100vw - 48px))">${strips(markSync, width, 'offset-strips-' + id)}</div>`,
    [['amber modern mono', 342]],
  ),
  parts: Object.entries({
    strips: [...BOX, 'display', 'overflow', 'attr.viewBox', 'attr.data-compact'],
    caption: SYNC_TEXT_PAINT, 'caption-jp': SYNC_TEXT_PAINT, unit: SYNC_TEXT_PAINT,
    band: ['fill', ...BOX], zero: SYNC_STROKE, now: SYNC_STROKE,
    edge: SYNC_STROKE, 'edge-bottom': SYNC_STROKE,
    history: [...SYNC_STROKE, 'strokeLinejoin', 'strokeLinecap'],
    'history-out': [...SYNC_STROKE, 'strokeLinejoin', 'strokeLinecap'],
    tick: SYNC_STROKE, 'tick-now': [...SYNC_STROKE, 'attr.data-zero'], time: SYNC_TEXT_PAINT,
    'time-now': [...SYNC_TEXT_PAINT, 'attr.data-zero'],
    ...Object.fromEntries(SYNC_STATES.flatMap(({ state }) => [
      ['row-' + state, ['display']],
      ['label-' + state, SYNC_TEXT_PAINT],
      ['strip-' + state, [...SYNC_STROKE, ...BOX]],
      ['value-' + state, SYNC_TEXT_PAINT],
      ['tag-' + state, ANIM],
      ['tag-frame-' + state, [...SYNC_STROKE, ...BOX]],
      ['tag-text-' + state, SYNC_TEXT_PAINT],
      ['tag-jp-' + state, SYNC_TEXT_PAINT],
    ])),
  }).map(([part, props]) => ({
    part,
    props,
    desktopOnly: part === 'caption-jp' || part.startsWith('tag-jp-'),
  })),
};

// ---- Standalone Scope: an alarmed scope, and a locked one whose plate stays hidden
function scope(m, state) {
  const out = state === 'out';
  const only = out ? m : (name) => (name === 'alarm' ? m('alarm-lock') : '');
  const wave = (lag) => Array.from({ length: 25 }, (_, j) => `${j ? 'L' : 'M'}${j * 20} ${(128 - 70 * Math.sin((j * Math.PI) / 3 + lag)).toFixed(1)}`).join('');
  return `<svg role="img" class="eu-sync-svg eu-sync-part eu-sync-scope" viewBox="0 0 480 266" data-state="${state}"${only('scope')}>
    <text class="eu-sync-cap" x="0" y="12"${only('caption')}>REFERENCE SCOPE <tspan class="eu-sync-cap-jp"${only('caption-jp')}>基準波形</tspan></text>
    <rect class="eu-sync-scope-bg" x="0" y="30" width="480" height="196"${only('bg')}></rect>
    <line class="eu-sync-grid" x1="60" x2="60" y1="30" y2="226"${only('grid')}></line>
    <line class="eu-sync-grid" data-zero="" x1="240" x2="240" y1="30" y2="226"${only('grid-zero')}></line>
    <path class="eu-sync-ref" d="${wave(0)}"${only('reference')}></path>
    ${(out ? ['lock', 'drift', 'out'] : ['lock']).map((trace, k) => `<path class="eu-sync-trace" data-sync-scope data-ch="${k}" data-state="${trace}" d="${wave(0.4 * (k + 1))}"${only('trace-' + trace)}></path>`).join('')}
    <rect class="eu-sync-scope-frame" x="0" y="30" width="480" height="196"${only('frame')}></rect>
    <text class="eu-sync-num" x="0" y="248" text-anchor="start"${only('number')}>−360</text>
    <text class="eu-sync-num" data-zero="" x="240" y="248" text-anchor="middle"${only('number-zero')}>0</text>
    <text class="eu-sync-unit" x="480" y="12" text-anchor="end"${only('unit')}>REF PHASE °</text>
    <g class="eu-sync-alarm" transform="translate(12 42)"${only('alarm')}>
      <rect width="182" height="50"${only('alarm-plate')}></rect>
      <text x="10" y="22"${only('alarm-text')}>OUT OF PHASE</text>
      <text class="eu-sync-alarm-jp" x="10" y="42"${only('alarm-jp')}>位相逸脱</text>
    </g>
  </svg>`;
}

const SCOPE = {
  name: 'scope',
  specimens: syncSpecimens(
    (width) => ['out', 'lock'].map((state) => `<div style="max-width: min(${width ?? 560}px, calc(100vw - 48px))">${scope(markSync, state)}</div>`).join(''),
    [['amber modern mono', 342]],
  ),
  parts: Object.entries({
    scope: [...BOX, 'display', 'overflow', 'attr.data-state'],
    caption: SYNC_TEXT_PAINT, 'caption-jp': SYNC_TEXT_PAINT, unit: SYNC_TEXT_PAINT,
    number: SYNC_TEXT_PAINT, 'number-zero': SYNC_TEXT_PAINT,
    bg: ['fill', ...BOX], frame: [...SYNC_STROKE, ...BOX],
    grid: SYNC_STROKE, 'grid-zero': SYNC_STROKE,
    reference: [...SYNC_STROKE, 'strokeLinejoin'],
    ...Object.fromEntries(['lock', 'drift', 'out'].map((state) => ['trace-' + state, [...SYNC_STROKE, 'strokeLinejoin', 'strokeLinecap', 'attr.data-state']])),
    alarm: ['display', ...ANIM],
    'alarm-plate': [...SYNC_STROKE, ...BOX],
    'alarm-text': SYNC_TEXT_PAINT, 'alarm-jp': SYNC_TEXT_PAINT,
    'alarm-lock': ['display', ...ANIM],
  }).map(([part, props]) => ({ part, props })),
};

// ---- Standalone Phase Plot: one lead per state, past the limit on both sides
function phasePlot(m) {
  const fx = (deg) => 243 + (deg / 90) * 227;
  const rows = [['lock', 4], ['drift', -20], ['out', 45]].map(([state, deg], k) => {
    const y = 38 + k * 24;
    const x = fx(deg);
    return `<g class="eu-sync-fan-row" data-state="${state}">
      <text class="eu-sync-lbl" x="0" y="${y + 4}"${m('label-' + state)}>LINK 0${k + 1}</text>
      <path class="eu-sync-fan" data-sync-fan d="M84 ${y}H${150 + k * 6}L${x.toFixed(1)} 226"${m('lead-' + state)}></path>
      <rect class="eu-sync-end" data-sync-end x="${(x - 3.5).toFixed(1)}" y="222.5" width="7" height="7"${m('end-' + state)}></rect>
    </g>`;
  }).join('');
  const ticks = [[-90, 'major'], [-75, 'minor'], [0, 'zero']].map(([deg, kind]) =>
    `<line class="eu-sync-tick"${kind === 'minor' ? '' : ' data-major=""'}${kind === 'zero' ? ' data-zero=""' : ''} x1="${fx(deg)}" x2="${fx(deg)}" y1="226" y2="${226 + (kind === 'zero' ? 10 : kind === 'major' ? 7 : 4)}"${m('tick-' + kind)}></line>`,
  ).join('');
  return `<svg role="img" class="eu-sync-svg eu-sync-part eu-sync-phase" viewBox="0 0 470 266" data-state="out"${m('phase')}>
    <text class="eu-sync-cap" x="0" y="12"${m('caption')}>PHASE CONVERGENCE <tspan class="eu-sync-cap-jp"${m('caption-jp')}>位相収束</tspan></text>
    <rect class="eu-sync-band" x="${fx(-30)}" y="216" width="${fx(30) - fx(-30)}" height="10"${m('band')}></rect>
    <line class="eu-sync-limit" x1="${fx(-30)}" x2="${fx(-30)}" y1="216" y2="232"${m('limit')}></line>
    <line class="eu-sync-limit" x1="${fx(30)}" x2="${fx(30)}" y1="216" y2="232"></line>
    ${rows}
    <line class="eu-sync-axis" x1="16" x2="470" y1="226" y2="226"${m('axis')}></line>
    ${ticks}
    <text class="eu-sync-num" x="16" y="248" text-anchor="middle"${m('number')}>−90</text>
    <text class="eu-sync-num" data-zero="" x="243" y="248" text-anchor="middle"${m('number-zero')}>±0</text>
    <text class="eu-sync-unit" x="470" y="12" text-anchor="end"${m('unit')}>OFFSET Δφ °</text>
  </svg>`;
}

const PHASE_PLOT = {
  name: 'phase-plot',
  specimens: syncSpecimens(
    (width) => `<div style="max-width: min(${width ?? 560}px, calc(100vw - 48px))">${phasePlot(markSync)}</div>`,
    [['amber modern mono', 342]],
  ),
  parts: Object.entries({
    phase: [...BOX, 'display', 'overflow', 'attr.data-state'],
    caption: SYNC_TEXT_PAINT, 'caption-jp': SYNC_TEXT_PAINT, unit: SYNC_TEXT_PAINT,
    number: SYNC_TEXT_PAINT, 'number-zero': SYNC_TEXT_PAINT,
    band: ['fill', ...BOX], limit: SYNC_STROKE, axis: SYNC_STROKE,
    'tick-major': SYNC_STROKE, 'tick-minor': SYNC_STROKE, 'tick-zero': SYNC_STROKE,
    ...Object.fromEntries(['lock', 'drift', 'out'].flatMap((state) => [
      ['label-' + state, SYNC_TEXT_PAINT],
      ['lead-' + state, [...SYNC_STROKE, 'strokeLinejoin', 'strokeLinecap']],
      ['end-' + state, [...SYNC_STROKE, ...BOX]],
    ])),
  }).map(([part, props]) => ({ part, props })),
};

const FLOW_PARTS = [];
const FLOW_FRAME = '<div class="eu-flow-demo"><div class="eu-flow" data-interactive style="height: 240px">';
const FLOW_REFERENCE_RESET = `<style>
  [data-component="flow"] { margin-inline: -8px; }
  [data-component="flow"] *, [data-component="flow"] *::before, [data-component="flow"] *::after { box-sizing: border-box; }
  @layer xyflow {
    [data-component="flow"] .react-flow__viewport { position: absolute; inset: 0; }
    [data-component="flow"] .react-flow__node { position: absolute; user-select: none; }
    [data-component="flow"] .react-flow__controls-button { display: flex; align-items: center; justify-content: center; user-select: none; }
    [data-component="flow"] .react-flow__controls-button svg { width: 100%; }
    [data-component="flow"] .react-flow__handle { position: absolute; }
    [data-component="flow"] .react-flow__handle-left { top: 50%; left: 0; }
    [data-component="flow"] .react-flow__handle-right { top: 50%; right: 0; }
  }
</style>`;
const flowPart = (name, markup, props, options = {}) => {
  const html = markup.includes('eu-flow-demo') ? markup : FLOW_FRAME + markup + '</div></div>';
  FLOW_PARTS.push(part(name,
    FLOW_REFERENCE_RESET + html,
    html.replace('class="eu-flow-cell"', 'class="eu-flow-cell" role="switch" tabindex="-1" aria-checked="false"'),
    { props, ...options },
  ));
};
const FLOW_BOX = [...BOX, ...POS, ...FLEX, 'top', 'bottom', 'left', 'right',
  'borderTopStyle', 'borderRightStyle', 'borderRightWidth', 'borderRightColor', 'borderLeftWidth', 'borderLeftColor', 'borderLeftStyle', 'marginTop',
  'marginBottom', 'marginLeft', 'marginRight', 'flexShrink'];
const FLOW_TEXT = ['textShadow', 'textAlign', 'textDecorationLine',
  'textDecorationThickness', 'textUnderlineOffset'];
const FLOW_STROKE = ['stroke', 'strokeWidth', 'strokeLinecap', 'strokeDasharray', 'strokeDashoffset', 'fill', 'filter'];
flowPart('frame', '<div class="eu-flow-demo"><div class="eu-flow" data-interactive style="height: 240px" %></div></div>',
  [...FLOW_BOX, 'backgroundImage']);
flowPart('vignette', '<div class="eu-flow" %></div>',
  [...POS, 'backgroundImage', 'content', 'display'], { pseudo: { reference: '::after', demo: '::after' } });
for (const state of ['ok', 'breach']) {
  const stack = (partName) => {
    const mark = (name) => partName === name ? ' %' : '';
    return `<div class="react-flow" style="position:relative;width:100%;height:100%"><div class="react-flow__viewport"><div class="react-flow__node">
      <div class="eu-flow-stack" data-size="md" data-hot="${state === 'ok' ? 'none' : 'all'}"
        style="--eu-flow-pitch:17px;--eu-flow-gap:3px;--eu-flow-gutter:38px;--eu-flow-cellw:56px"${mark('stack')}>
        <div class="eu-flow-body"${mark('body')}>
          <div class="eu-flow-gutter"${mark('gutter')}><span class="eu-flow-tag" style="top:0"${mark('tag')}>A-1</span></div>
          <div class="eu-flow-column"${mark('column')}></div>
          <div class="eu-flow-rows"><div class="eu-flow-row" data-state="${state}"${mark('row')}>
            <span class="eu-flow-row-gutter"${mark('row-gutter')}></span>
            <span class="eu-flow-cell"${mark('cell')}></span><span class="eu-flow-label"${mark('label')}>cmpwrd</span>
          </div></div>
        </div><div class="eu-flow-name"${mark('name')}>KRsys</div>
      </div></div></div></div>`;
  };
  for (const name of ['stack', 'body', 'gutter', 'tag', 'column', 'row', 'row-gutter', 'cell', 'label', 'name']) {
    flowPart(`${name}-${state}`, stack(name), [...FLOW_BOX, ...FLOW_TEXT, ...ANIM]);
  }
  if (state === 'ok') {
    flowPart('tag-rule', stack('tag'), [...FLOW_BOX, 'content'], {
      pseudo: { reference: '::after', demo: '::after' },
    });
  }
  const listing = (partName) => {
    const mark = (name) => partName === name ? ' %' : '';
    return `<div class="eu-flow-listing" data-state="${state}" style="--eu-flow-line:10px;--eu-flow-side:120px"${mark('listing')}>
      <div class="eu-flow-listing-title"${mark('title')}>Q-prog</div>
      <div class="eu-flow-listing-main"${mark('listing-main')}>
        <div class="eu-flow-listing-side" style="width:120px;height:30px"${mark('listing-side')}>
          <div class="eu-flow-section" style="top:0"${mark('section')}>
            <span class="eu-flow-section-label"${mark('section-label')}>regbl_0a</span>
            <span class="eu-flow-section-row"${mark('section-row')}>jzpara_k_c</span>
          </div></div>
        <div class="eu-flow-listing-box" style="width:222px"${mark('listing-box')}>
          <div class="eu-flow-lines" style="height:30px;--eu-flow-count:3"${mark('lines')}>
            <div class="eu-flow-lines-roll"${mark('roll')}>
              <div class="eu-flow-line" style="--l:1"${mark('line')}>07 1B JMP.A</div>
            </div></div>
          <span class="eu-flow-port" style="top:10px"${mark('port')}></span>
        </div></div></div>`;
  };
  const names = state === 'ok'
    ? ['listing', 'title', 'listing-main', 'listing-side', 'section', 'section-label', 'section-row', 'listing-box', 'lines', 'roll', 'line', 'port']
    : ['title', 'listing-box', 'roll', 'line'];
  for (const name of names) {
    flowPart(`${name}-${state}`, listing(name), [...FLOW_BOX, ...FLOW_TEXT, ...ANIM, 'transform']);
  }
  if (state === 'breach') {
    flowPart('scan', listing('lines'), [...FLOW_BOX, ...ANIM, 'content', 'transform'], {
      pseudo: { reference: '::after', demo: '::after' },
    });
  }
  for (const weight of [1, 2, 3]) {
    flowPart(`edge-${state}-${weight}`, `<svg width="200" height="20"><path class="eu-flow-edge"
      data-state="${state}" data-weight="${weight}" d="M2 10h196" fill="none" %></path></svg>`, FLOW_STROKE);
  }
}
for (const dir of ['fwd', 'rev']) {
  flowPart(`packet-${dir}`, `<svg width="200" height="20"><path class="eu-flow-packet"
    style="--eu-flow-travel:200ms" data-dir="${dir}" data-weight="3" d="M2 10h196" pathLength="1" fill="none" %></path></svg>`,
    [...FLOW_STROKE, ...ANIM]);
}
for (const [name, variant, disabled] of [
  ['intrude', 'emergency', false], ['purge', 'nominal', false], ['purge-disabled', 'nominal', true], ['fit', 'secondary', false],
]) {
  const label = name.split('-')[0].toUpperCase();
  const state = disabled ? 'disabled' : '';
  FLOW_PARTS.push(part(name,
    `<button class="eu-btn" data-variant="${variant}" ${state} %>${label}</button>`,
    `<button class="btn btn-sm btn-${variant}" ${state} %>${label}</button>`,
    { focus: !disabled, press: !disabled, props: [...FLOW_BOX, 'touchAction', 'webkitTapHighlightColor'] },
  ));
}
// Links leave from the handles, so their offsets are where each line starts.
const FLOW_HANDLE = [...POS, 'top', 'right', 'bottom', 'left', 'width', 'boxHeight', 'transform', 'opacity'];
for (const [name, markup] of [
  ['handle-right', '<div class="eu-flow-row" style="--eu-flow-pitch:17px;--eu-flow-gap:3px"><span class="eu-flow-label">cmpwrd<span class="react-flow__handle react-flow__handle-right eu-flow-handle" %></span></span></div>'],
  ['handle-left', '<div class="eu-flow-row" style="--eu-flow-pitch:17px;--eu-flow-gap:3px"><span class="react-flow__handle react-flow__handle-left eu-flow-handle" %></span></div>'],
  ['handle-port', '<span class="eu-flow-port" style="top:10px"><span class="react-flow__handle react-flow__handle-left eu-flow-handle" %></span></span>'],
]) flowPart(name, markup, FLOW_HANDLE);
// A cell the keyboard can reach: the same switch on both sides.
const focusCell = FLOW_FRAME +
  '<div style="--eu-flow-pitch:17px;--eu-flow-gap:3px;--eu-flow-cellw:56px"><span class="eu-flow-cell" role="switch" tabindex="0" aria-checked="false" style="display:block" %></span></div></div></div>';
FLOW_PARTS.push(part('cell-focus', FLOW_REFERENCE_RESET + focusCell, focusCell,
  { focus: true, props: [...FLOW_BOX, 'touchAction', 'webkitTapHighlightColor'] }));
const cameraButton = (inner, button = '') =>
  `<div class="eu-flow-controls react-flow__controls"><button class="react-flow__controls-button" aria-label="Camera"${button}>${inner}</button></div>`;
const cameraIcon = (mark = '') => `<svg viewBox="0 0 32 30"${mark}><path d="M0 0h32v30H0z"></path></svg>`;
flowPart('zoom', cameraButton(cameraIcon(), ' %'), [...FLOW_BOX, 'transform'], { focus: true, press: true });
flowPart('zoom-icon', cameraButton(cameraIcon(' %')), [...FLOW_BOX, 'maxWidth', 'maxHeight', 'fill']);
const FLOW = { name: 'flow', parts: FLOW_PARTS };

const TOPO_BOX = [...BOX, 'display'];
const TOPO_POSITION = ['position', 'top', 'right', 'bottom', 'left'];
const TOPO_BUTTON = [...TOPO_BOX, 'appearance', 'transitionTimingFunction', 'webkitTapHighlightColor', 'attr.aria-pressed'];

function topoSpecimen(name, height) {
  const matrix = name === 'matrix';
  const mark = (part) => ` data-part="${name}-${part}"`;
  const elevationTicks = ['+1,400M', '+1,000M', '+600M', '+200M', '-200M'];
  const buttons = ['3D', 'TOP', 'LOW', '−', '+'].map((text, i) => {
    const state = ['3d', 'top', 'low', 'zoom-out', 'zoom-in'][i];
    const attrs = i < 3 ? `aria-pressed="${i === (matrix ? 1 : 0)}"` : 'style="padding: 6px 8px"';
    return `<button class="eu-tm-view-btn" type="button" ${attrs}${mark(state)}>${text}</button>`;
  }).join('');
  return `<div class="eu-tm" data-interactive${mark('root')}>
    <div class="eu-tm-stage" style="height: ${height}px"${mark('stage')}>
      <canvas class="eu-tm-canvas" data-bloom aria-hidden="true"${mark('canvas')}></canvas>
      <div class="eu-tm-floating-views" role="group" aria-label="Viewport controls"${mark('views')}>${buttons}</div>
      <div class="eu-tm-hud" data-has-top-right${mark('hud')}>
        <svg class="eu-tm-leader-svg" aria-hidden="true"${mark('leader')}>
          <path class="eu-tm-leader-path" data-tone="${matrix ? 'amber' : 'red'}" style="opacity: ${matrix ? 1 : 0}"${mark('leader-path')}></path>
        </svg>
        ${matrix ? `<button class="eu-tm-hotspot" type="button" data-tone="amber" aria-label="NORTHEAST HIGH" aria-pressed="true" data-locked style="transform: translate(50px, 85px)"${mark('high')}>
          <span class="eu-tm-brackets" aria-hidden="true"${mark('brackets')}></span>
        </button>
        <button class="eu-tm-hotspot" type="button" data-tone="mint" aria-label="SOUTHWEST LOW" aria-pressed="false" style="transform: translate(50px, 210px)" data-part="matrix-low-marker matrix-marker-ring" data-focus-part="matrix-low-marker"></button>
        <div class="eu-tm-callout" data-tone="amber" data-pinned role="status" style="opacity: 1; transform: translate(90px, 85px)"${mark('callout')}>
          <div class="eu-tm-callout-head"${mark('callout-head')}>
            <span class="eu-tm-callout-name"${mark('callout-name')}>NORTHEAST HIGH</span>
            <span class="eu-tm-callout-tag"${mark('callout-tag')}>PINNED</span>
          </div>
          <div class="eu-tm-callout-meta"${mark('callout-meta')}>GRID +0.25, -0.25 · VAL 1,400M</div>
        </div>
        <div class="eu-tm-ruler" aria-hidden="true"${mark('ruler')}>${elevationTicks.map((tick, i) => {
          const read = i === 0 ? mark : () => '';
          return `<div class="eu-tm-ruler-tick"${read('tick')}><span class="eu-tm-ruler-bar"${read('bar')}></span><span class="eu-tm-ruler-val"${read('value')}>${tick}</span></div>`;
        }).join('')}</div>` : `<div class="eu-tm-callout" data-tone="red" role="status" style="opacity: 0"${mark('callout')}></div>`}
      </div>
    </div>
  </div>`;
}

const TOPO_ZONE_TONES = ['red', 'amber', 'yellow', 'mint', 'blue'];
const TOPO_ZONES = `<div class="eu-tm">
  <div class="eu-tm-stage" style="height: 420px">
    <div class="eu-tm-hud">${TOPO_ZONE_TONES.map((tone, i) =>
      `<span class="eu-tm-route-tag" data-tone="${tone}" style="opacity: 1; transform: translate3d(100px, ${60 + i * 40}px, 0) translate(-50%, -50%)" data-part="zones-label-${tone}">${tone} zone</span>`,
    ).join('')}</div>
  </div>
</div>`;

// The legend's swatch colour comes from the item's tone, mint when it has none.
const TOPO_LEGEND_TONES = ['mint', 'amber', 'yellow', 'red', 'blue'];
const TOPO_LEGEND = `<div class="eu-tm">
  <div class="eu-tm-stage" style="height: 220px">
    <div class="eu-tm-hud">
      <div class="eu-tm-layer-legend" role="group" aria-label="Active layers" data-part="legend">${TOPO_LEGEND_TONES.map((tone) =>
        `<div class="eu-tm-layer-item" data-tone="${tone}" data-part="legend-item-${tone}"><span class="eu-tm-layer-swatch" aria-hidden="true" data-part="legend-swatch-${tone}"></span><span data-part="legend-label-${tone}">${tone} layer</span></div>`,
      ).join('')}</div>
    </div>
  </div>
</div>`;
const TOPO_LEGEND_TEXT = ['color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'whiteSpace', 'userSelect', 'cursor'];

// The load status shares the telemetry line, or stands alone when telemetry is off.
const TOPO_STATUS = `<div class="eu-tm">
  <div class="eu-tm-stage" style="height: 120px">
    <div class="eu-tm-hud">
      <div class="eu-tm-telemetry" data-part="status-telemetry"><span>AZM 022° · ELV 38°</span><span data-part="status-telemetry-item"> · LOADING…</span></div>
    </div>
  </div>
  <div class="eu-tm-stage" style="height: 120px">
    <div class="eu-tm-hud"><div class="eu-tm-telemetry" data-part="status-alone">ELEVATION UNAVAILABLE</div></div>
  </div>
</div>`;
const TOPO_STATUS_TEXT = [...TOPO_BOX, ...TOPO_POSITION, 'fontVariantNumeric', 'textShadow', 'textTransform', 'whiteSpace', 'userSelect', 'cursor'];

// The gallery's region selector, toggles and coordinates form. Eva has no such panel.
const TOPO_CONTROLS = `<div class="flex flex-wrap items-end gap-4">
  <fieldset class="fieldset"><label class="fieldset-legend" data-part="region-label">Region</label><select class="select" data-part="region-select"><option>GEOFRONT CRATER</option></select></fieldset>
  <fieldset class="fieldset"><legend class="fieldset-legend" data-part="region-legend">Overlays</legend><label class="label" data-part="region-toggle"><input type="checkbox" class="checkbox" checked data-part="region-checkbox" />Markers</label></fieldset>
  <fieldset class="fieldset"><label class="fieldset-legend">Latitude</label><input class="input w-36" value="35.34" data-part="region-input" /></fieldset>
  <button type="submit" class="btn my-1" data-part="region-submit">Recentre</button>
  <div class="alert alert-error" role="alert" data-part="region-error">Not covered by the bundled elevation data.</div>
</div>`;
const TOPO_CONTROL_PROPS = [...BOX, 'display', 'whiteSpace', 'userSelect', 'cursor', 'rowGap', 'columnGap'];

// Header strip, badges, readouts, foot and fallback: the body parts the matrix and flat maps do not draw.
const TOPO_TONES = ['red', 'amber', 'yellow', 'mint', 'blue'];
const topoMark = (part) => ` data-part="${part}"`;
const TOPO_EXPAND = '<svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 5.5V2H5.5" stroke="currentColor" stroke-width="1.4"></path></svg>';
const topoFsButton = (part, label) => `<button type="button" class="eu-tm-fs-btn" aria-label="${label}"${topoMark(part)}>${TOPO_EXPAND}</button>`;
const TOPO_CHROME = `<div class="eu-tm">
  <div class="eu-tm-head"${topoMark('head')}>
    <div class="eu-tm-title-wrap"${topoMark('title-wrap')}>
      <span class="eu-tm-jp"${topoMark('jp')}>地形図</span>
      <div class="eu-tm-title-stack"${topoMark('title-stack')}>
        <span class="eu-tm-title"${topoMark('title')}>TOPOLOGY</span>
        <span class="eu-tm-sub"${topoMark('sub')}>SECTOR 07</span>
      </div>
    </div>
    <div class="eu-tm-head-right"${topoMark('head-right')}>
      <div class="eu-tm-views" role="group" aria-label="Camera angle"${topoMark('head-views')}>
        <button type="button" class="eu-tm-view-btn" aria-pressed="true"${topoMark('head-view')}>3D</button>
      </div>
      ${topoFsButton('head-fs', 'Open fullscreen')}
      ${TOPO_TONES.map((tone) => `<span class="eu-tm-badge" data-tone="${tone}"${topoMark('badge-' + tone)}>LIVE</span>`).join('')}
    </div>
  </div>
  <div class="eu-tm-stage" style="height: 300px">
    <div class="eu-tm-floating-views">${topoFsButton('float-fs', 'Open fullscreen')}</div>
    <div class="eu-tm-hud">
      <div class="eu-tm-callout" data-tone="red" style="opacity: 1"><div class="eu-tm-callout-detail"${topoMark('callout-detail')}>detail</div></div>
      <div class="eu-tm-readouts"${topoMark('readouts')}>${TOPO_TONES.map((tone) =>
        `<div class="eu-tm-readout-row" data-tone="${tone}"${topoMark('readout-' + tone)}><span class="eu-tm-readout-k"${topoMark('readout-k-' + tone)}>ALT</span><span class="eu-tm-readout-v"${topoMark('readout-v-' + tone)}>0.94</span><span class="eu-tm-readout-bar"${topoMark('readout-bar-' + tone)}><i style="width: 50%"${topoMark('readout-fill-' + tone)}></i></span></div>`,
      ).join('')}</div>
    </div>
  </div>
  <div class="eu-tm-stage" style="height: 120px"><div class="eu-tm-fallback"${topoMark('fallback')}>WEBGL UNAVAILABLE</div></div>
  <div class="eu-tm-foot"${topoMark('foot')}>CONTOUR INTERVAL 150M</div>
</div>`;

// The fullscreen dialog. The transform keeps each fixed dialog inside its own box.
const topoDialog = (tag, attrs, inner) =>
  `<div style="position: relative; height: 420px; transform: translateZ(0)"><${tag} class="eu-tm-fs-dialog" ${attrs}>${inner}</${tag}></div>`;
const topoFullscreen = (side) => {
  const tag = side === 'demo' ? 'dialog' : 'div';
  const open = side === 'demo' ? 'open ' : '';
  const backdrop = side === 'demo'
    ? `<dialog class="eu-tm-fs-dialog" style="display: none"${topoMark('fs-backdrop')}></dialog>`
    : `<div class="eu-dialog-backdrop" style="position: static"${topoMark('fs-backdrop')}></div>`;
  return backdrop + `<div class="eu-tm-placeholder" style="height: 40px"${topoMark('placeholder')}></div>` +
    topoDialog(tag, `${open}${topoMark('fs-dialog')}`, `<div class="eu-tm eu-tm--fs"${topoMark('fs-root')}>
      <div class="eu-tm-stage"${topoMark('fs-stage')}><div class="eu-tm-floating-views">${topoFsButton('fs-exit', 'Exit fullscreen')}</div></div>
      <div class="eu-tm-fs-footer"${topoMark('fs-footer')}>FOOTER</div>
    </div>`) +
    topoDialog(tag, `${open}data-ending-style${topoMark('fs-ending')}`, '');
};

const TOPO_TEXT = ['display', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'whiteSpace', 'userSelect', 'cursor', 'fontVariantNumeric', 'textAlign'];
const TOPO_FLEXBOX = ['display', 'position', 'flexDirection', 'flexWrap', 'alignItems', 'justifyContent', 'rowGap', 'columnGap', 'marginLeft', 'marginTop', 'minWidth', 'minHeight', 'flexGrow', 'flexShrink', 'flexBasis', 'overflow', 'userSelect', 'touchAction', 'cursor'];
const topoPart = (part, props, extra = {}) => ({ part, props: [...new Set([...BOX, ...props])], ...extra });
const TOPO_EXTRA_PARTS = [
  ...['head', 'title-wrap', 'title-stack', 'head-right'].map((part) => topoPart(part, TOPO_FLEXBOX)),
  topoPart('jp', [...TOPO_TEXT, 'transform', 'transformOrigin']),
  ...['title', 'sub', 'callout-detail', 'foot', 'fs-footer'].map((part) => topoPart(part, [...TOPO_TEXT, 'marginTop', 'flexGrow', 'flexShrink'])),
  topoPart('head-views', TOPO_FLEXBOX),
  topoPart('head-view', TOPO_BUTTON, { focus: true, press: true }),
  ...['head-fs', 'float-fs', 'fs-exit'].map((part) =>
    topoPart(part, [...TOPO_BUTTON, ...TOPO_FLEXBOX, 'transitionTimingFunction', 'borderLeftWidth', 'borderLeftColor'], { focus: true, press: true })),
  ...TOPO_TONES.map((tone) => topoPart('badge-' + tone, [...TOPO_TEXT, 'alignItems'])),
  topoPart('readouts', [...TOPO_FLEXBOX, ...TOPO_POSITION]),
  ...TOPO_TONES.flatMap((tone) => [
    topoPart('readout-' + tone, [...TOPO_TEXT, 'alignItems', 'columnGap', 'gridTemplateColumns']),
    topoPart('readout-k-' + tone, TOPO_TEXT),
    topoPart('readout-v-' + tone, TOPO_TEXT),
    topoPart('readout-bar-' + tone, ['display', 'overflow']),
    topoPart('readout-fill-' + tone, ['display']),
  ]),
  topoPart('fallback', [...TOPO_TEXT, 'placeItems']),
  topoPart('placeholder', ['display']),
  ...['fs-dialog', 'fs-ending'].map((part) => topoPart(part, [
    ...TOPO_POSITION, 'display', 'flexDirection', 'zIndex', 'maxWidth', 'maxHeight', 'marginTop', 'marginLeft', 'overflow',
    'color', 'transform', 'opacity', 'boxShadow', 'transitionProperty', 'transitionDuration', 'transitionTimingFunction',
  ])),
  { part: 'fs-backdrop', props: ['backgroundColor'], pseudo: { demo: '::backdrop' } },
  topoPart('fs-root', TOPO_FLEXBOX),
  topoPart('fs-stage', TOPO_FLEXBOX),
];

const TOPO_MARKUP = topoSpecimen('matrix', 320) + topoSpecimen('flat', 260) + TOPO_ZONES + TOPO_LEGEND + TOPO_STATUS;
const TOPO_MAP = {
  name: 'topo-map',
  specimens: {
    reference: PAUSE_REFERENCE + TOPO_MARKUP + TOPO_CHROME + topoFullscreen('reference'),
    demo: PAUSE + TOPO_MARKUP + TOPO_CONTROLS + TOPO_CHROME + topoFullscreen('demo'),
  },
  parts: [
    ...TOPO_EXTRA_PARTS,
    ...['matrix', 'flat'].flatMap((name) => [
      ...Object.entries({
        root: [...TOPO_BOX, 'position', 'minWidth', 'flexDirection', 'overflow'],
        stage: [...TOPO_BOX, 'position', 'overflow', 'attr.style'],
        canvas: TOPO_BOX,
        views: [...TOPO_BOX, ...TOPO_POSITION, 'zIndex'],
        hud: [...TOPO_BOX, 'position', 'inset', 'zIndex', 'pointerEvents', 'attr.data-has-top-right'],
        leader: [...TOPO_BOX, 'position', 'inset', 'overflow'],
        'leader-path': ['fill', 'stroke', 'strokeWidth', 'transitionTimingFunction'],
        callout: [...TOPO_BOX, ...TOPO_POSITION, 'minWidth', 'maxWidth', 'pointerEvents', 'willChange', 'transform', 'transitionTimingFunction'],
      }).map(([part, props]) => ({ part: name + '-' + part, props })),
      ...['3d', 'top', 'low', 'zoom-out', 'zoom-in'].map((part) => ({
        part: name + '-' + part, props: TOPO_BUTTON, focus: true, press: true,
      })),
    ]),
    ...Object.entries({
      brackets: [...TOPO_BOX, 'position', 'inset', 'backgroundImage', 'backgroundPosition', 'backgroundRepeat', 'backgroundSize'],
      'callout-head': [...TOPO_BOX, 'alignItems', 'justifyContent', 'marginBottom'],
      'callout-name': TOPO_BOX,
      'callout-tag': TOPO_BOX,
      'callout-meta': [...TOPO_BOX, 'fontVariantNumeric'],
      ruler: [...TOPO_BOX, ...TOPO_POSITION, 'flexDirection', 'alignItems', 'justifyContent'],
      tick: [...TOPO_BOX, 'alignItems'],
      bar: TOPO_BOX,
      value: [...TOPO_BOX, 'fontVariantNumeric'],
    }).map(([part, props]) => ({ part: 'matrix-' + part, props })),
    ...['high', 'low-marker'].map((part) => ({
      part: 'matrix-' + part,
      props: [...TOPO_BUTTON, ...TOPO_POSITION, 'pointerEvents', 'transform'],
      focus: true,
      press: true,
    })),
    ...['label', 'select', 'legend', 'toggle', 'checkbox', 'input', 'submit', 'error'].map((part) => ({
      part: 'region-' + part,
      props: TOPO_CONTROL_PROPS,
      focus: ['select', 'checkbox', 'input', 'submit'].includes(part),
      frozen: true,
    })),
    ...['telemetry', 'telemetry-item', 'alone'].map((part) => ({ part: 'status-' + part, props: TOPO_STATUS_TEXT })),
    {
      part: 'matrix-marker-ring',
      pseudo: { reference: '::after', demo: '::after' },
      props: [...TOPO_BOX, 'content', 'position', 'inset', 'transitionTimingFunction'],
    },
    {
      part: 'legend',
      props: [...TOPO_BOX, ...TOPO_POSITION, 'flexDirection', 'alignItems', 'rowGap', 'backgroundColor', 'pointerEvents'],
    },
    ...TOPO_LEGEND_TONES.flatMap((tone) => [
      { part: 'legend-item-' + tone, props: [...TOPO_BOX, ...TOPO_LEGEND_TEXT, 'alignItems', 'columnGap'] },
      { part: 'legend-swatch-' + tone, props: [...TOPO_BOX, 'backgroundColor', 'flexShrink'] },
      { part: 'legend-label-' + tone, props: [...TOPO_BOX, ...TOPO_LEGEND_TEXT] },
    ]),
    ...TOPO_ZONE_TONES.map((tone) => ({
      part: 'zones-label-' + tone,
      props: [...TOPO_BOX, ...TOPO_POSITION, 'fontStyle', 'textShadow', 'pointerEvents', 'transform', 'transitionTimingFunction'],
    })),
  ],
};

// ---- Gauges, tiles, plates, hex field, waveform: Eva's own class names on both sides.
// `fx(name, width, doc, props, extra, target)` reads element `target` (default: the part's own name) of `doc`.
const fx = (name, width, doc, props, extra = {}, target = name) =>
  inst(name, () => `<div style="width: ${width}px; max-width: 100%">${doc((n) => (n === target ? ' %' : ''))}</div>`, { props, ...extra });
const TEXT = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'textTransform', 'color'];
const BOXED = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'borderRadius', 'boxShadow'];

// ---- Meter
const mtrDoc = ({ tone = 'mint', size = 'md', cells = 0, indeterminate = false, box = true } = {}) => (m) => {
  const track = cells
    ? `<div class="eu-mtr-cells" data-size="${size}"${m('cells')}>${Array.from({ length: cells }, (_, i) => `<span class="eu-mtr-cell"${i < cells / 2 ? ' data-lit=""' : ''}${i === 0 ? m('cell-lit') : i === cells - 1 ? m('cell') : ''}></span>`).join('')}</div>`
    : `<div class="eu-prog-track" data-size="${size}"${indeterminate ? ' data-indeterminate=""' : ''}${m('track')}><div class="eu-prog-fill eu-mtr-fill"${indeterminate ? ' data-indeterminate=""' : ' style="width: 64%"'}${m('fill')}></div></div>`;
  return `<div class="eu-progress eu-mtr${box ? ' eu-life-box eu-mtr-box' : ''}" data-tone="${tone}" role="meter"${m('root')}><div class="eu-prog-head"${m('head')}><span class="eu-field-label"${m('label')}>CORE LOAD</span><span class="eu-ctrl-val eu-mtr-val" aria-hidden="true"${m('val')}>64%</span></div><div class="eu-mtr-rail"${m('rail')}>${track}<span class="eu-mtr-mark" style="inset-inline-start: 30%"${m('mark')}></span></div><div class="eu-mtr-ticks"${m('ticks')}><span class="eu-mtr-tick" data-major="" style="inset-inline-start: 0%"${m('tick-major')}></span><span class="eu-mtr-tick" style="inset-inline-start: 50%"${m('tick')}></span><span class="eu-mtr-tick" data-major="" style="inset-inline-start: 100%"${m('tick-last')}></span></div></div>`;
};
const mt = (name, props, opts, extra, target) => fx(name, 360, mtrDoc(opts), props, extra, target);
const TRACK = ['position', 'width', 'boxHeight', 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'overflow', 'borderRadius', 'boxShadow'];
const GRID = ['display', 'gridAutoFlow', 'gridAutoColumns', 'gridTemplateColumns', 'gridTemplateRows', 'columnGap', 'rowGap'];
const METER = {
  name: 'meter',
  parts: [
    mt('root', ['display', 'flexDirection', 'rowGap', 'width', ...BOXED]),
    mt('root-plain', ['paddingTop', 'paddingLeft', 'borderTopWidth', 'backgroundColor'], { box: false }, {}, 'root'),
    mt('head', ['display', 'justifyContent', 'alignItems', 'marginBottom']),
    mt('label', TEXT),
    mt('val', [...TEXT, 'marginLeft', 'minWidth', 'textAlign']),
    mt('rail', ['position', 'width']),
    ...['sm', 'md', 'lg'].map((size) => mt(`track-${size}`, TRACK, { size }, {}, 'track')),
    ...['sm', 'lg'].map((size) => mt(`fill-${size}`, ['height', 'boxHeight'], { size }, {}, 'fill')),
    ...['mint', 'amber', 'red', 'grey'].map((tone) => mt(`fill-${tone}`, ['backgroundColor', 'height', 'boxHeight', 'transitionProperty', 'transitionDuration', 'boxShadow'], { tone }, {}, 'fill')),
    mt('fill-indeterminate', ['width', 'backgroundColor', 'opacity', ...ANIM], { indeterminate: true }, {}, 'fill'),
    mt('mark', ['position', 'width', 'backgroundColor', 'opacity', 'pointerEvents', 'marginLeft', 'boxHeight']),
    mt('ticks', ['position', 'boxHeight', 'marginTop']),
    mt('tick', ['position', 'width', 'boxHeight', 'backgroundColor']),
    mt('tick-major', ['boxHeight']),
    mt('tick-last', ['transform']),
    ...['sm', 'md', 'lg'].map((size) => mt(`cells-${size}`, [...GRID, 'width', 'boxHeight'], { size, cells: 8 }, {}, 'cells')),
    mt('cell', ['backgroundColor', 'borderTopWidth', 'borderTopColor'], { cells: 8 }),
    mt('cell-lit', ['backgroundColor', 'borderTopWidth', 'borderTopColor'], { cells: 8 }),
    mt('cell-lit-red', ['backgroundColor', 'borderTopColor'], { cells: 8, tone: 'red' }, {}, 'cell-lit'),
  ],
};

// ---- Level Bars
const lbColumns = [
  { label: 'A', lit: 6, bad: false, marks: { 0: 'seg-off', 2: 'seg-lit', 3: 'seg-lit-even' }, labelPart: 'lbl' },
  { label: 'B', lit: 3, bad: true, marks: { 5: 'seg-bad' }, labelPart: 'lbl-bad' },
  { label: 'C', lit: 5, bad: false, tone: 'amber', marks: { 3: 'seg-amber' }, labelPart: 'lbl-amber' },
];
const lbDoc = () => (m) => {
  const count = 8;
  const toneAttr = ({ tone }) => tone ? ` data-tone="${tone}"` : '';
  const stateAttrs = (column) => ` data-bad="${column.bad}"${toneAttr(column)}`;
  const columns = lbColumns.map((column, i) => {
    const cells = Array.from({ length: count }, (_, j) =>
      `<span class="eu-life-seg" data-lit="${count - j <= column.lit}"${stateAttrs(column)}${m(column.marks[j])}></span>`,
    ).join('');
    return `<div class="eu-life-segs" role="meter" aria-label="${column.label}"${toneAttr(column)}${i === 0 ? m('segs') : ''}>${cells}</div>`;
  }).join('');
  const labels = lbColumns.map((column) =>
    `<span class="eu-life-lbl"${stateAttrs(column)}${m(column.labelPart)}>${column.label}</span>`,
  ).join('');
  return `<div class="eu-mtr eu-mtr-lb eu-life-box eu-mtr-box" role="group"${m('root')}><div class="eu-life-head"${m('head')}><span>INTEGRITY</span><span class="eu-txt-alert"${m('alert')}>MIN 55%</span></div><div class="eu-mtr-lb-plot"${m('plot')}><div class="eu-safety-line" style="bottom: 55%" aria-hidden="true"${m('line')}></div>${columns}</div><div class="eu-mtr-lb-labels" aria-hidden="true"${m('labels')}>${labels}</div></div>`;
};
const lb = (name, props, extra, target) => fx(name, 360, lbDoc(), props, extra, target);
const SEG = ['backgroundColor', 'boxHeight', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'boxShadow'];
const LEVEL_BARS = {
  name: 'level-bars',
  parts: [
    lb('root', ['display', 'flexDirection', 'width', ...BOXED]),
    lb('head', ['display', 'justifyContent', 'columnGap', 'marginBottom', ...TEXT]),
    lb('alert', ['color']),
    lb('plot', ['position', ...GRID]),
    lb('line', ['position', 'inset', 'top', 'transform', 'pointerEvents', 'boxHeight', 'backgroundColor', 'boxShadow']),
    lb('segs', [...GRID, 'width']),
    lb('seg-lit', SEG),
    lb('seg-lit-even', SEG),
    lb('seg-bad', [...SEG, 'backgroundImage']),
    lb('seg-off', SEG),
    lb('seg-amber', SEG),
    lb('labels', [...GRID, 'marginTop', 'textAlign']),
    lb('lbl', TEXT),
    lb('lbl-bad', ['color']),
    lb('lbl-amber', ['color']),
  ],
};

// ---- Stat Tile
const stDoc = (tone) => (m) =>
  `<div class="eu-sync-ro eu-sync-part" data-tone="${tone}"${m('root')}><span class="eu-sync-ro-k"${m('key')}>SYNC RATIO <i${m('key-jp')}>同期率</i></span><span class="eu-sync-ro-v" data-bloom="text"${m('value')}><b${m('num')}>41.3</b><small${m('unit')}>%</small></span><span class="eu-sync-ro-sub"${m('sub')}>NOMINAL BAND 35 TO 60</span></div>`;
const st = (name, props, tone = 'default', target) => fx(name, 220, stDoc(tone), props, {}, target);
const STAT_TILE = {
  name: 'stat-tile',
  parts: [
    st('root', ['display', 'flexDirection', 'rowGap', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'minWidth', 'width', 'fontFamily', 'color', 'boxHeight']),
    st('key', [...TEXT, 'whiteSpace']),
    st('key-jp', [...TEXT, 'marginLeft', 'display']),
    st('value', ['display', 'alignItems', 'columnGap', 'color', 'fontVariantNumeric']),
    st('num', [...TEXT, 'fontVariantNumeric']),
    st('unit', TEXT),
    st('sub', [...TEXT, 'minHeight', 'whiteSpace', 'overflow', 'textOverflow']),
    ...['ok', 'warn', 'alert'].map((tone) => st(`value-${tone}`, ['color'], tone, 'value')),
    ...['ok', 'warn', 'alert'].map((tone) => st(`num-${tone}`, ['color'], tone, 'num')),
  ],
};

// ---- Status Plate
const spDoc = (tone, jp = true) => (m) =>
  `<div class="eu-sync-plate eu-sync-part" data-tone="${tone}" role="status"${m('root')}>NOMINAL ${jp ? `<i${m('jp')}>正常</i>` : ''}</div>`;
const sp = (name, props, tone, target, jp) => fx(name, 220, spDoc(tone, jp), props, {}, target);
const PLATE = ['display', 'whiteSpace', ...TEXT, 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'backgroundColor', 'borderRadius', 'boxHeight', 'width', 'boxShadow'];
const STATUS_PLATE = {
  name: 'status-plate',
  parts: [
    ...['neutral', 'ok', 'warn', 'alert'].map((tone) => sp(`plate-${tone}`, PLATE, tone, 'root')),
    sp('plate-bare', ['paddingTop', 'boxHeight', 'width'], 'ok', 'root', false),
    ...['neutral', 'alert'].map((tone) => sp(`jp-${tone}`, [...TEXT, 'marginLeft', 'fontStyle', 'display'], tone, 'jp')),
  ],
};

// ---- Hex Field (the canvas is drawn by script; only its box is read)
const hexDoc = ({ frame = 'amber', top = 'name' } = {}) => (m) =>
  `<div class="eu-atf" data-mode="field" data-frame="${frame}" data-bands="both"${m('root')}><div class="eu-atf-band eu-atf-band-top"${m('band-top')}>${top === 'name' ? `<div class="eu-atf-nameplate"${m('nameplate')}><span${m('nameplate-text')}>絶対領域</span></div>` : ''}</div><div class="eu-atf-stage"${m('stage')}><canvas class="eu-atf-canvas" role="img" aria-label="field"${m('canvas')}></canvas><div class="eu-atf-spread" aria-hidden="true"${m('spread')}><div class="eu-atf-tags"${m('tags')}><div class="eu-atf-tag"${m('tag')}><span class="eu-atf-tag-code"${m('tag-code')}>CODE:601</span><span class="eu-atf-tag-label"${m('tag-label')}>PATTERN BLUE</span></div></div><div class="eu-atf-alarm"${m('alarm')}><span class="eu-atf-alarm-line"${m('alarm-line')}>WARNING</span><span class="eu-atf-alarm-word"${m('alarm-word')}>ALERT</span></div></div><div class="eu-atf-plate-outer" aria-live="polite"${m('plate-outer')}><div class="eu-atf-plate-inner"${m('plate-inner')}><div class="eu-atf-unit"${m('unit')}>A.T. FIELD</div><div class="eu-atf-headline"${m('headline')}>HEXAGONAL MONITOR</div><div class="eu-atf-rule" aria-hidden="true"${m('rule')}></div><div class="eu-atf-subline"${m('subline')}>OPERATION CALLOUT</div></div></div></div><div class="eu-atf-band eu-atf-band-bot"${m('band-bot')}></div></div>`;
const hx = (name, props, opts, target) => fx(name, 447, hexDoc(opts), props, {}, target);
const HEX_TEXT = [...TEXT, 'whiteSpace', 'textShadow', 'transform', 'display'];
const HEX_BOX = ['backgroundColor', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'boxShadow', 'outlineColor'];
const HEX_FIELD = {
  name: 'hex-field',
  parts: [
    hx('root', ['display', 'flexDirection', 'width', 'overflow', 'userSelect', ...HEX_BOX]),
    hx('root-frameless', ['borderTopWidth', 'boxShadow', 'backgroundColor'], { frame: 'none' }, 'root'),
    hx('band-top', ['position', 'display', 'alignItems', 'justifyContent', 'boxHeight', 'flexGrow', 'flexShrink', 'backgroundImage', 'borderTopWidth', 'borderTopColor', 'boxShadow']),
    hx('band-top-empty', ['boxHeight'], { top: 'none' }, 'band-top'),
    hx('band-bot', ['boxHeight', 'borderTopWidth', 'backgroundImage', 'boxShadow']),
    hx('nameplate', ['position', 'display', 'alignItems', 'justifyContent', 'boxHeight', 'paddingLeft', 'paddingRight', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'boxShadow']),
    hx('nameplate-text', HEX_TEXT),
    hx('stage', ['position', 'width', 'boxHeight', 'minHeight', 'aspectRatio', 'cursor', 'overflow', 'flexGrow']),
    hx('canvas', ['position', 'inset', 'display', 'width', 'height']),
    hx('spread', ['position', 'inset', 'pointerEvents', 'display', 'alignItems', 'justifyContent', 'columnGap', 'paddingTop', 'paddingLeft', ...TEXT, 'textShadow']),
    hx('tags', ['display', 'flexDirection', 'alignItems', 'rowGap']),
    hx('tag', ['display', 'flexDirection', 'paddingTop', 'paddingLeft', ...HEX_BOX]),
    hx('tag-code', HEX_TEXT),
    hx('tag-label', HEX_TEXT),
    hx('alarm', ['display', 'flexDirection', 'alignItems', 'marginLeft', 'paddingTop', 'paddingLeft', 'outlineStyle', 'outlineWidth', 'outlineOffset', ...HEX_BOX]),
    hx('alarm-line', [...HEX_TEXT, 'borderBottomWidth', 'paddingBottom']),
    hx('alarm-word', HEX_TEXT),
    hx('plate-outer', ['position', 'left', 'bottom', 'transform', 'width', 'paddingTop', 'pointerEvents', ...HEX_BOX]),
    hx('plate-inner', ['paddingTop', 'paddingLeft', 'color', 'textShadow', ...HEX_BOX]),
    hx('unit', HEX_TEXT),
    hx('headline', [...HEX_TEXT, 'marginTop']),
    hx('rule', ['boxHeight', 'marginTop', 'marginBottom', 'backgroundColor', 'boxShadow']),
    hx('subline', HEX_TEXT),
  ],
};

// ---- Waveform (the canvas is drawn by script; only its box is read)
const wfPlot = (m) =>
  `<div class="eu-wf-plot"${m('plot')}><canvas class="eu-wf-canvas" role="img" aria-label="wave"${m('canvas')}></canvas></div>`;
const wfDoc = ({ alert = false } = {}) => (m) =>
  `<div class="eu-wf" data-chrome=""${alert ? ' data-alert="true"' : ''}${m('root')}><div class="eu-wf-head"${m('head')}><div class="eu-wf-titles"${m('titles')}><div class="eu-wf-title"${m('title')}>Harmonics</div><div class="eu-wf-sub"${m('sub')}>pattern blue trace</div></div><div class="eu-wf-readout" aria-live="polite"${m('readout')}><span class="eu-wf-readout-lbl"${m('readout-lbl')}>SYNC</span><span class="eu-wf-readout-val"${m('readout-val')}>41.3<small${m('readout-unit')}>%</small></span></div></div>${wfPlot(m)}<div class="eu-wf-legend"${m('legend')}><span${m('legend-item')}><i style="background: var(--wf-main-2, var(--wf-skin-main-2))" aria-hidden="true"${m('swatch')}></i>MAIN</span><span><i style="background: var(--wf-ref-1, var(--wf-skin-ref-1))" aria-hidden="true"${m('swatch-ref')}></i>REF</span></div></div>`;
const wf = (name, props, opts, target) => fx(name, 480, wfDoc(opts), props, {}, target);
// HARMONICS_SKIN fallbacks from reference/evangelion-react/theme.tsx.
const wfSwatch = (name, token, fallbacks) => {
  const sample = wf(name, ['display', 'width', 'height', 'borderRadius', 'backgroundColor']);
  const skin = THEMES.map(({ reference }, i) =>
    `.eu-shell[data-theme="${reference}"] { --wf-skin-${token}: ${fallbacks[i]}; }`,
  ).join('');
  return { ...sample, reference: `<style>${skin}</style>${sample.reference}` };
};
const wfBare = (name, props, target) =>
  fx(name, 480, (m) => `<div style="height: 240px"><div class="eu-wf"${m('root')}>${wfPlot(m)}</div></div>`, props, {}, target);
const WF_ROOT = ['display', 'flexDirection', 'width', 'color', 'rowGap', 'boxHeight', 'minWidth', ...BOXED];
const WF_READOUT = ['borderTopColor', 'borderTopWidth'];
const WAVEFORM = {
  name: 'waveform',
  parts: [
    wf('root', WF_ROOT),
    wfBare('root-bare', ['display', 'width', 'boxHeight', 'rowGap', 'paddingTop', 'borderTopWidth', 'backgroundColor'], 'root'),
    wf('head', ['display', 'justifyContent', 'alignItems', 'columnGap', 'flexWrap']),
    wf('titles', ['minWidth']),
    wf('title', TEXT),
    wf('sub', [...TEXT, 'marginTop']),
    wf('readout', ['display', 'flexDirection', 'alignItems', 'rowGap', 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderTopColor', 'borderRadius']),
    wf('readout-lbl', TEXT),
    wf('readout-val', [...TEXT, 'fontVariantNumeric']),
    wf('readout-unit', [...TEXT, 'marginLeft']),
    wf('readout-alert', [...WF_READOUT, 'borderRadius'], { alert: true }, 'readout'),
    wf('readout-val-alert', ['color'], { alert: true }, 'readout-val'),
    wf('plot', ['position', 'flexGrow', 'flexShrink', 'minHeight', 'width', 'boxHeight', 'overflow']),
    wfBare('plot-bare', ['flexGrow', 'flexShrink', 'boxHeight'], 'plot'),
    wf('canvas', ['position', 'inset', 'display', 'width', 'height']),
    wf('legend', ['display', 'justifyContent', 'columnGap', 'rowGap', 'flexWrap', ...TEXT]),
    wf('legend-item', ['display', 'alignItems', 'columnGap']),
    wfSwatch('swatch', 'main-2', ['rgba(216, 78, 180, 0.9)', 'rgba(232, 68, 31, 0.8)', 'rgba(170, 170, 170, 0.85)']),
    wfSwatch('swatch-ref', 'ref-1', ['rgba(94, 227, 155, 0.92)', 'rgba(158, 156, 150, 0.85)', 'rgba(140, 140, 140, 0.85)']),
  ],
};

// ---- Area, Bar and Line Chart: Eva's own class names and markup, with fixed
// geometry (the components compute it from data; the rendering tests cover that).
// Each component is one specimen whose elements carry the part names, so the page
// holds a few cards and not one per part.
const CH_ROOT = ['position', 'display', 'flexDirection', 'rowGap', 'minWidth', ...BOXED, 'borderTopStyle', 'borderLeftWidth', 'borderLeftColor', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing'];
const CH_TEXT = [...TEXT, 'textShadow', 'display'];
const CH_STROKE = ['stroke', 'strokeWidth', 'strokeDasharray', 'strokeLinecap', 'strokeLinejoin', 'filter', 'opacity', 'display'];
const CH_SVG_TEXT = ['fill', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'display'];
const CH_BOXES = ['display', 'flexDirection', 'alignItems', 'justifyContent', 'columnGap', 'rowGap', 'flexWrap'];
const CH_TAG = ['display', 'alignItems', 'columnGap', ...TEXT, ...BOXED, 'borderLeftWidth', 'textShadow', 'boxHeight'];
const CH_TRANSITION = ['transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'transitionDelay'];
const CH_TONES = ['amber', 'red', 'blue', 'mint', 'grey'];

const chHead = (m, { title = 'title', status = false, ranges = false } = {}) =>
  `<div class="eu-ac-head"${m('head')}><div class="eu-ac-titles"${m('titles')}><div class="eu-ac-title"${m(title)}>Sync ratio<span class="eu-ac-jp"${m('jp')}>同調率</span></div><div class="eu-ac-desc"${m('desc')}>Last six months</div></div>${
    status
      ? `<ul class="eu-chart-status" aria-label="Status"${m('status')}>${['amber', 'red', 'mint'].map((tone, i) => `<li data-tone="${tone}" style="--i: ${i}"${m('status-' + tone)}><span${m('status-label-' + tone)}>RADIATION</span><b${m('status-value-' + tone)}>NEGATIVE</b></li>`).join('')}</ul>`
      : ''
  }${
    ranges
      ? `<div class="eu-ac-ranges" role="group" aria-label="Range"${m('ranges')}><button type="button" class="eu-ac-range" aria-pressed="true"${m('range-pressed')}>6M</button><button type="button" class="eu-ac-range" aria-pressed="false"${m('range')}>3M</button></div>`
      : ''
  }</div>`;
const chTip = (m) =>
  `<div class="eu-ac-tip" style="left: 60px"${m('tip')}><div class="eu-ac-tip-x"${m('tip-x')}>APR</div><div class="eu-ac-tip-row" data-tone="blue"${m('tip-row')}><i${m('tip-swatch')}></i><span>Sync</span><b${m('tip-value')}>186</b></div></div>`;
const chLegend = (m) =>
  `<div class="eu-ac-legend"${m('legend')}>${CH_TONES.map((tone) => `<span data-tone="${tone}"${m('legend-item-' + tone)}><i${m('legend-swatch-' + tone)}></i>${tone}</span>`).join('')}</div>`;
const chFoot = (m) =>
  `<div class="eu-ac-foot"${m('foot')}><div class="eu-ac-foot-main"${m('foot-main')}>Trending up by 5.2% this month</div><div class="eu-ac-foot-note"${m('foot-note')}>JAN to JUN</div></div>`;
const chCursor = (m, tone = 'amber') =>
  `<g class="eu-ac-cursor"><line x1="200" x2="200" y1="10" y2="134"${m('cursor')}></line><circle cx="200" cy="60" r="3.5" data-tone="${tone}"${m('cursor-dot')}></circle></g>`;
const chSvg = (m, inner) =>
  `<svg width="480" height="160" viewBox="0 0 480 160" role="img" aria-label="Chart"${m('svg')}>${inner}</svg>`;
const ch = (part, props, extra = {}) => ({ part, props, ...extra });
/** A specimen component: `build(m)` returns cards, `m(name)` marks a part.
 *  `also` names further parts read from the same element (a pseudo-element). */
function chart(name, width, parts, build, also = {}) {
  const names = new Set(parts.map((p) => p.part));
  const m = (n) => (names.has(n) ? ` data-part="${[n, ...(also[n] ?? [])].join(' ')}"` : '');
  const cards = `<div style="width: ${width}px; max-width: 100%">${build(m)}</div>`;
  return { name, specimens: { reference: PAUSE_REFERENCE + cards, demo: PAUSE + cards }, parts };
}
const chGrid = (m, cls = 'eu-ac-grid') => `<line class="${cls}" x1="40" x2="472" y1="40" y2="40"${m('grid')}></line>`;

/** The parts every card shares: card, head, tooltip, legend and footer. */
const chShared = () => [
  ch('root', CH_ROOT),
  ch('head', CH_BOXES),
  ch('titles', ['display', 'minWidth']),
  ch('title', [...CH_BOXES, ...BOXED, 'borderTopStyle', 'borderLeftWidth', 'textShadow', ...TEXT, 'boxHeight']),
  ch('jp', [...CH_TEXT, 'opacity']),
  ch('desc', [...CH_TEXT, 'marginTop', 'paddingLeft']),
  ch('tip', ['position', 'top', 'left', 'minWidth', 'pointerEvents', ...BOXED, ...TEXT]),
  ch('tip-x', [...TEXT, 'marginBottom']),
  ch('tip-row', ['display', 'gridTemplateColumns', 'alignItems', 'columnGap', 'color']),
  ch('tip-swatch', [...BOX, 'display', 'backgroundColor']),
  ch('tip-value', ['color', 'fontWeight', 'fontVariantNumeric']),
  ch('legend', [...CH_BOXES, ...TEXT]),
  ...CH_TONES.flatMap((tone) => [
    ch(`legend-item-${tone}`, ['display', 'alignItems', 'columnGap']),
    ch(`legend-swatch-${tone}`, [...BOX, 'display', 'backgroundColor']),
  ]),
  ch('foot', ['display', 'flexDirection', 'rowGap', 'paddingTop']),
  ch('foot-main', CH_TEXT),
  ch('foot-note', CH_TEXT),
  ch('plot', ['position', 'width']),
  ch('svg', ['display', 'overflow', 'touchAction', 'width', 'height']),
  ch('grid', CH_STROKE),
  ch('cursor', CH_STROKE),
  ch('cursor-dot', ['fill', 'stroke', 'strokeWidth']),
];

const areaDoc = (m) =>
  `<div class="eu-ac"${m('root')}>${chHead(m, { ranges: true })}<div class="eu-ac-plot"${m('plot')}>${chSvg(m, `${chGrid(m)}<text class="eu-ac-tick" x="32" y="40" text-anchor="end" dominant-baseline="central"${m('tick')}>200</text>${CH_TONES.map((tone) => `<g class="eu-ac-series" data-tone="${tone}"><path class="eu-ac-area" d="M40 80L472 40L472 134L40 134Z"${m('area-' + tone)}></path><path class="eu-ac-line" d="M40 80L472 40"${m('line-' + tone)}></path></g>`).join('')}${chCursor(m)}`)}${chTip(m)}</div>${chLegend(m)}${chFoot(m)}</div>`;
const galleryDoc = (m) =>
  `<div class="eu-ac-gallery"${m('gallery')}><div class="eu-ac eu-ac-wide"${m('wide')}>A</div><div class="eu-ac">B</div></div>`;
const RANGE = ['appearance', 'display', 'borderLeftWidth', 'borderLeftStyle', 'borderLeftColor', 'webkitTapHighlightColor', 'boxHeight', 'fontVariantNumeric'];
const AREA_CHART = chart('area-chart', 560, [
  ...chShared(),
  ch('ranges', ['display', 'borderTopStyle']),
  ch('range', RANGE, { focus: true, press: true }),
  ch('range-pressed', RANGE, { focus: true }),
  ch('tick', CH_SVG_TEXT),
  ...CH_TONES.flatMap((tone) => [
    ch(`area-${tone}`, ['fill', 'fillOpacity']),
    ch(`line-${tone}`, ['fill', ...CH_STROKE]),
  ]),
  ch('gallery', ['display', 'gridTemplateColumns', 'columnGap', 'rowGap', 'width']),
  ch('wide', ['gridColumn', 'width']),
], (m) => areaDoc(m) + galleryDoc(m));

// ---- Bar Chart
const barRects = (m, spike) =>
  [undefined, 'warn', 'alert'].map((level) => `<rect class="eu-bc-step" x="60" width="30" fill="currentColor"${level ? ` data-level="${level}"` : ''} style="y: 40px; height: 60px; --i: 2"${m(`${spike}step${level ? '-' + level : ''}`)}></rect>`).join('') +
  [...CH_TONES.map((tone) => [tone]), ['mint', 'warn'], ['mint', 'alert']].map(([tone, level]) => `<rect class="eu-bc-bar" data-tone="${tone}"${level ? ` data-level="${level}"` : ''} x="100" width="30" rx="4" style="y: 40px; height: 60px; --i: 2"${m(`${spike}bar-${level ?? tone}`)}></rect>`).join('');
const barDoc = ({ spike = false, hit = false } = {}) => (m) =>
  `<div class="eu-ac eu-bc"${spike ? ' data-spike=""' : ''}${m('root')}>${chHead(m, { status: true })}<div class="eu-ac-plot"${m('plot')}>${chSvg(m, `<defs><linearGradient id="bc-g">${CH_TONES.map((tone) => `<stop offset="0" class="eu-bc-stop-top" data-tone="${tone}"${m('stop-top-' + tone)}></stop><stop offset="1" class="eu-bc-stop-low" data-tone="${tone}"${m('stop-low-' + tone)}></stop>`).join('')}</linearGradient></defs>${chGrid(m)}<text class="eu-ac-tick" x="32" y="40" text-anchor="end"${m('tick')}>200</text><rect class="eu-bc-hover" x="40" y="6" width="40" height="114"${m('hover')}></rect><g class="eu-bc-bars"${m('bars')}>${barRects(m, spike ? 'spike-' : '')}</g><g class="eu-bc-plate"${m('plate')}><g class="eu-bc-guides"><line x1="40" x2="40" y1="22" y2="120"${m('guide')}></line></g><g class="eu-bc-ruler"><line x1="44" x2="44" y1="6" y2="17"${m('ruler')}></line></g><g class="eu-bc-rise"${m('rise')}><rect x="0" y="0" width="1" height="1"></rect></g><g class="eu-bc-caps"><rect class="eu-bc-cap" x="150" y="100" width="36" height="11" rx="5.5" style="--j: 2"${m('cap')}></rect></g></g><rect class="eu-bc-impact" x="60" width="30" y="0" height="15"${m('impact')}></rect><line class="eu-bc-ceiling"${hit ? ' data-hit=""' : ''} x1="40" x2="472" y1="6" y2="6"${m('ceiling')}></line><g class="eu-bc-axis"><line class="eu-bc-axis-line" x1="40" x2="472" y1="121" y2="121"${m('axis-line')}></line><line class="eu-bc-axis-line2" x1="40" x2="472" y1="132" y2="132"${m('axis-line2')}></line><line class="eu-bc-axis-tick" x1="46" x2="46" y1="125" y2="129"${m('axis-tick')}></line><line class="eu-bc-axis-tick" data-major="" x1="40" x2="40" y1="122" y2="132"${m('axis-tick-major')}></line></g><text class="eu-ac-tick eu-bc-xlabel" x="80" y="152" text-anchor="middle"${m('xlabel')}>00</text>${chCursor(m)}`)}${chTip(m)}</div><ul class="eu-chart-tags"${m('tags')}><li${m('tag')}>SHIFT A</li></ul>${chLegend(m)}${chFoot(m)}</div>`;
const BAR_MARK = ['display', 'fill', 'filter', 'opacity', 'transformBox', 'transformOrigin', ...CH_TRANSITION, ...ANIM];
const chStatus = () => [
  ch('status', [...CH_BOXES, 'marginLeft', 'listStyleType', 'paddingLeft']),
  ...['amber', 'red', 'mint'].flatMap((tone) => [
    ch(`status-${tone}`, [...CH_TAG, ...ANIM]),
    ch(`status-label-${tone}`, CH_TEXT),
    ch(`status-value-${tone}`, CH_TEXT),
  ]),
];
const BAR_CHART = chart('bar-chart', 560, [
  ...chShared(),
  ...chStatus(),
  ch('status-dot', [...BOX, 'content', 'display', 'backgroundColor', 'borderRadius'], { pseudo: { reference: '::before', demo: '::before' } }),
  ch('status-colon', ['content'], { pseudo: { reference: '::after', demo: '::after' } }),
  ch('tags', [...CH_BOXES, 'listStyleType', 'paddingLeft', 'marginTop', 'marginBottom']),
  ch('tag', CH_TAG),
  ch('tick', CH_SVG_TEXT),
  ch('xlabel', CH_SVG_TEXT),
  ch('hover', ['fill', 'fillOpacity']),
  ch('bars', ['display']),
  ch('plate', ['display']),
  ch('guide', CH_STROKE),
  ch('ruler', CH_STROKE),
  ch('rise', ['transformBox', 'transformOrigin', ...ANIM]),
  ch('cap', BAR_MARK),
  ch('impact', ['fill', 'filter', 'pointerEvents']),
  ...['ceiling', 'ceiling-spike', 'ceiling-hit', 'axis-line', 'axis-line2', 'axis-tick', 'axis-tick-major'].map((name) => ch(name, CH_STROKE)),
  ...CH_TONES.flatMap((tone) => [
    ch(`stop-top-${tone}`, ['stopColor']),
    ch(`stop-low-${tone}`, ['stopColor']),
    ch(`bar-${tone}`, BAR_MARK),
  ]),
  ...['bar-warn', 'bar-alert', 'step', 'step-warn', 'step-alert', 'spike-step', 'spike-step-alert', 'spike-bar-mint', 'spike-bar-alert'].map((name) => ch(name, BAR_MARK)),
], (m) =>
  barDoc()(m) +
  // a spiking card for the marks and the ceiling, and one with the ceiling struck
  barDoc({ spike: true })((n) => (n === 'ceiling' ? m('ceiling-spike') : n.startsWith('spike-') ? m(n) : '')) +
  barDoc({ spike: true, hit: true })((n) => (n === 'ceiling' ? m('ceiling-hit') : '')),
{ 'status-amber': ['status-dot'], 'status-label-amber': ['status-colon'] });

// ---- Line Chart
const lineDoc = (m) =>
  `<div class="eu-ac eu-lc"${m('root')}>${chHead(m, { status: true })}<div class="eu-ac-plot"${m('plot')}>${chSvg(m, `${chGrid(m, 'eu-ac-grid eu-lc-row')}<g class="eu-lc-cols"><line x1="46" x2="46" y1="4" y2="134"${m('col')}></line></g><g class="eu-lc-cross"><path d="M96 40H104M100 36V44"${m('cross')}></path></g><g class="eu-lc-ruler"${m('ruler')}><line class="eu-lc-ruler-spine" x1="38" x2="38" y1="4" y2="134"${m('spine')}></line><line class="eu-lc-ruler-tick" x1="34" x2="38" y1="40" y2="40"${m('ruler-tick')}></line></g><text class="eu-ac-tick eu-lc-ylabel" x="32" y="40" text-anchor="end" dominant-baseline="central"${m('ylabel')}>12</text><line class="eu-lc-floor" x1="38" x2="470" y1="134" y2="134"${m('floor')}></line><text class="eu-ac-tick eu-lc-xlabel" x="46" y="154"${m('xlabel')}>JAN</text><line class="eu-lc-limit" x1="46" x2="470" y1="30" y2="30"${m('limit')}></line>${CH_TONES.map((tone, k) => `<g class="eu-ac-series" data-tone="${tone}"><path class="eu-lc-line" d="M46 100L470 40" pathLength="1" style="--k: ${k}"${m('line-' + tone)}></path><circle class="eu-lc-dot" cx="46" cy="100" r="3"${m('dot-' + tone)}></circle></g>`).join('')}${chCursor(m)}`)}<div class="eu-lc-alarm" aria-live="polite"${m('alarm')}><span${m('alarm-first')}>NEAR LIMIT</span><span${m('alarm-last')}>DANGER</span></div>${chTip(m)}</div>${chLegend(m)}${chFoot(m)}</div>`;
const LINE_CHART = chart('line-chart', 560, [
  ...chShared(),
  ...chStatus(),
  ch('col', CH_STROKE),
  ch('cross', ['fill', ...CH_STROKE]),
  ch('ruler', ['display']),
  ch('spine', CH_STROKE),
  ch('ruler-tick', CH_STROKE),
  ch('ylabel', CH_SVG_TEXT),
  ch('xlabel', CH_SVG_TEXT),
  ch('floor', CH_STROKE),
  ch('limit', CH_STROKE),
  ...CH_TONES.flatMap((tone) => [
    ch(`line-${tone}`, ['fill', 'strokeDashoffset', ...CH_STROKE, ...ANIM]),
    ch(`dot-${tone}`, ['fill', 'stroke', 'strokeWidth']),
  ]),
  ch('alarm', ['position', 'top', 'right', 'bottom', 'pointerEvents', ...CH_BOXES]),
  ...['alarm-first', 'alarm-last'].map((name) => ch(name, [...CH_TAG, 'borderTopStyle', ...ANIM])),
], lineDoc);

const INSTRUMENTS = [ALERT_FLASH, EMERGENCY_HEX, EMERGENCY, COUNTDOWN, CONNECTORS, SYNC_BLOCK, OFFSET_STRIPS, SCOPE, PHASE_PLOT, TOPO_MAP, FLOW, METER, LEVEL_BARS, STAT_TILE, STATUS_PLATE, HEX_FIELD, WAVEFORM, AREA_CHART, BAR_CHART, LINE_CHART];

// ---- System Map: one SVG per layout in Eva's class names, at fixed coordinates.
const smG = (name, inner, cls, attrs = '') => `<g class="${cls}"${attrs}${name ? ` data-part="${name}"` : ''}>${inner}</g>`;
const smMark = (name) => ` data-part="${name}"`;
const SM_POINTS = '0,0 96,0 110,14 110,56 0,56';
const SM_BAR = '0,0 120,0 120,10 0,10';
const smAt = (x, y, inner) => `<g transform="translate(${x} ${y})">${inner}</g>`;
const smSlab = (name, status, x, y, attrs = '') => smAt(x, y, smG(name ? `slab-${name}` : '',
  `<polygon class="eu-sm-slab-shape" points="${SM_POINTS}"${smMark(`shape-${name}`)} />` +
  `<g class="eu-sm-breach" aria-hidden="true"${smMark(`breach-${name}`)}><rect x="8" y="4" width="15" height="7"${smMark(`breach-rect-${name}`)} /></g>` +
  `<text class="eu-sm-slab-label" x="55" y="30" text-anchor="middle" style="--fs: 16"${smMark(`label-${name}`)}>UNIT</text>` +
  `<text class="eu-sm-slab-value" x="55" y="46" text-anchor="middle" style="--fs: 11"${smMark(`value-${name}`)}>99.9</text>`,
  'eu-sm-slab', ` data-status="${status}"${attrs} role="button" tabindex="0"`));
const smCore = (name, status, x, y, attrs = '') => smAt(x, y, smG(`core-${name}`,
  `<rect class="eu-sm-core-shape" x="0" y="0" width="150" height="34"${smMark(`core-shape-${name}`)} />` +
  `<text class="eu-sm-core-label" x="75" y="22" text-anchor="middle" style="--fs: 14"${smMark(`core-label-${name}`)}>MAGI</text>`,
  'eu-sm-core', ` data-status="${status}"${attrs} role="button" tabindex="0"`));
const smVerdict = (verdict, x, y) => smAt(x, y, smG('',
  `<rect x="0" y="0" width="30" height="66"${smMark(`verdict-rect-${verdict}`)} /><text x="15" y="28" text-anchor="middle" style="--fs: 20"${smMark(`verdict-text-${verdict}`)}>可</text>`,
  'eu-sm-verdict', ` data-verdict="${verdict}" aria-hidden="true"`));
const smLabel = (state, x, y) => smAt(x, y, smG('',
  `<rect x="0" y="0" width="52" height="14"${smMark(`link-rect-${state}`)} /><text x="26" y="10" text-anchor="middle" style="--fs: 9"${smMark(`link-text-${state}`)}>LINK</text>`,
  'eu-sm-link-label', ` data-state="${state}"`));
const smResult = (tone, x, y) => smAt(x, y, smG('',
  `<rect x="0" y="0" width="60" height="24"${smMark(`result-rect-${tone}`)} /><text x="30" y="17" text-anchor="middle" style="--fs: 13"${smMark(`result-text-${tone}`)}>OK</text>`,
  'eu-sm-result', ` data-tone="${tone}"`));
const smBar = (state, part, x, y) => smAt(x, y, state === 'severed'
  ? `<g class="eu-sm-bar" data-state="severed"><polygon points="${SM_BAR}"${smMark(part)} /></g>`
  : `<polygon class="eu-sm-bar" data-state="${state}" points="${SM_BAR}"${smMark(part)} />`);
const smPacket = (state, part, x, y) => `<rect class="eu-sm-packet" data-state="${state}" x="${x}" y="${y}" width="10" height="10"${smMark(part)} />`;
const smMap = (layout, height, inner, mark = '') =>
  `<div style="width: 560px; max-width: 100%"><div class="eu-sysmap" data-layout="${layout}"${mark && smMark(mark)}><svg class="eu-sysmap-svg" viewBox="0 0 560 ${height}" role="group" aria-label="${layout}"${mark && smMark('svg-' + layout)}>${inner}</svg></div></div>`;

const SM_TRIAD = smMap('triad', 620,
  smAt(0, 0, `<g class="eu-sm-group"><polygon class="eu-sm-group-frame" points="4,14 552,14 552,60 4,60"${smMark('group-frame')} /><text class="eu-sm-group-label" x="8" y="10" text-anchor="start"${smMark('group-label')}>CLUSTER</text></g>`) +
  smBar('ok', 'bar-ok', 10, 20) + smBar('warn', 'bar-warn', 150, 20) + smBar('severed', 'bar-severed', 290, 20) +
  `<line class="eu-sm-trace" x1="430" y1="25" x2="550" y2="25"${smMark('trace')} />` +
  smPacket('ok', 'packet-ok', 20, 40) + smPacket('warn', 'packet-warn', 40, 40) +
  smLabel('ok', 10, 70) + smLabel('warn', 80, 70) + smLabel('severed', 150, 70) + smLabel('offline', 220, 70) +
  smSlab('ok', 'ok', 10, 100) + smSlab('warn', 'warn', 150, 100) + smSlab('fail', 'fail', 290, 100) + smSlab('idle', 'idle', 430, 100) +
  smSlab('offline', 'offline', 10, 180) + smSlab('selected', 'ok', 150, 180, ' data-selected=""') + smSlab('fail-selected', 'fail', 290, 180, ' data-selected=""') +
  smCore('ok', 'ok', 10, 260) + smCore('fail', 'fail', 190, 260) + smCore('selected', 'ok', 370, 260, ' data-selected=""') +
  smVerdict('approve', 10, 320) + smVerdict('reject', 60, 320) + smVerdict('pending', 110, 320) +
  ['approve', 'reject', 'pending'].map((v, i) => `<text class="eu-sm-verdict-mark" data-verdict="${v}" x="${200 + i * 40}" y="350" text-anchor="end" style="--fs: 10"${smMark('mark-' + v)}>可決</text>`).join('') +
  `<g class="eu-sm-file"${smMark('file')}><text x="10" y="420" data-strong="" style="--fs: 16"${smMark('file-strong')}>CODE : 601</text><text x="10" y="440" style="--fs: 11"${smMark('file-line')}>PRIORITY AAA</text></g>` +
  `<g class="eu-sm-title"><text class="eu-sm-title-jp" x="550" y="440" text-anchor="end" style="--fs: 28"${smMark('title-jp')}>提訴</text></g>` +
  smResult('ok', 10, 470) + smResult('warn', 90, 470) + smResult('fail', 170, 470), 'root-triad');

const SM_RING = smMap('ring', 200,
  smBar('ok', 'flat-ok', 10, 20) + smBar('warn', 'flat-warn', 150, 20) + smBar('severed', 'flat-severed', 290, 20) +
  smPacket('ok', 'flat-packet', 20, 40) + smSlab('flat', 'ok', 10, 60), 'root-ring');

const smMeta = (hot) => `<span class="eu-sysmap-demo-meta"${hot ? ' data-hot=""' : ''}${smMark(hot ? 'meta-hot' : 'meta')}>FAILED <strong${smMark(hot ? 'meta-hot-strong' : 'meta-strong')}>01</strong></span>`;
const SM_PAGE = `<div style="width: 560px; max-width: 100%"><div class="eu-sysmap-demo"${smMark('demo')}>${smMeta(false)}${smMeta(true)}</div><div class="eu-dash-sysmap"${smMark('dash')}>map</div></div>`;

const SM_SHAPE = ['fill', 'stroke', 'strokeWidth', 'strokeDasharray', 'strokeLinejoin'];
const SM_TEXT = ['fill'];
const smParts = (names, props, extra = {}) => names.map((part) => ({ part, props, ...extra }));
const smButtons = (names, shape) => smParts(names, ['cursor', 'display', 'touchAction', 'webkitTapHighlightColor'],
  { focus: true, press: true, states: { target: shape, props: ['stroke', 'strokeWidth'] } });
const SM_STATUSES = ['ok', 'warn', 'fail', 'idle', 'offline', 'selected', 'fail-selected', 'flat'];
const SYSTEM_MAP = {
  name: 'system-map',
  specimens: {
    reference: PAUSE_REFERENCE + SM_TRIAD + SM_RING + SM_PAGE,
    demo: PAUSE + SM_TRIAD + SM_RING + SM_PAGE,
  },
  parts: [
    ...smParts(['root-triad', 'root-ring'], ['display', 'position', 'width', 'boxHeight', 'overflowX', 'overflowY', 'scrollbarWidth']),
    ...smParts(['svg-triad', 'svg-ring'], ['display', 'width', 'height', 'overflow']),
    ...smParts(['group-frame'], SM_SHAPE),
    ...smParts(['group-label'], SM_TEXT),
    ...smParts(['bar-ok', 'bar-warn', 'bar-severed', 'flat-ok', 'flat-warn', 'flat-severed', 'trace'], SM_SHAPE),
    ...smParts(['packet-ok', 'packet-warn', 'flat-packet'], ['fill']),
    ...smParts(['ok', 'warn', 'severed', 'offline'].map((s) => 'link-rect-' + s), ['fill', 'stroke', 'strokeWidth']),
    ...smParts(['ok', 'warn', 'severed', 'offline'].map((s) => 'link-text-' + s), SM_TEXT),
    ...smButtons(['slab-ok', 'slab-warn', 'slab-fail', 'slab-idle', 'slab-offline', 'slab-selected'], '.eu-sm-slab-shape'),
    ...smParts(SM_STATUSES.map((s) => 'shape-' + s), SM_SHAPE),
    ...smParts(SM_STATUSES.map((s) => 'label-' + s), SM_TEXT),
    ...smParts(SM_STATUSES.map((s) => 'value-' + s), SM_TEXT),
    ...smParts(['breach-ok', 'breach-fail'], ['display']),
    ...smParts(['breach-rect-fail'], ['fill']),
    ...smButtons(['core-ok', 'core-fail', 'core-selected'], '.eu-sm-core-shape'),
    ...smParts(['ok', 'fail', 'selected'].map((s) => 'core-shape-' + s), SM_SHAPE),
    ...smParts(['ok', 'fail', 'selected'].map((s) => 'core-label-' + s), SM_TEXT),
    ...smParts(['approve', 'reject', 'pending'].map((v) => 'verdict-rect-' + v), ['fill', 'stroke', 'strokeWidth']),
    ...smParts(['approve', 'reject', 'pending'].flatMap((v) => ['verdict-text-' + v, 'mark-' + v]), SM_TEXT),
    ...smParts(['file', 'file-strong', 'file-line', 'title-jp'], SM_TEXT),
    ...smParts(['ok', 'warn', 'fail'].map((t) => 'result-rect-' + t), ['fill', 'stroke', 'strokeWidth']),
    ...smParts(['ok', 'warn', 'fail'].map((t) => 'result-text-' + t), SM_TEXT),
    ...smParts(['demo'], ['display', 'flexDirection', 'width']),
    ...smParts(['meta', 'meta-strong', 'meta-hot', 'meta-hot-strong'], []),
    ...smParts(['dash'], ['display', 'alignItems', 'flexGrow', 'flexShrink', 'flexBasis']),
  ],
};
// the builders mark every element; only the parts listed above are read
const smListed = new Set(SYSTEM_MAP.parts.map(({ part }) => part));
for (const side of ['reference', 'demo']) {
  SYSTEM_MAP.specimens[side] = SYSTEM_MAP.specimens[side].replace(/ data-part="([^"]*)"/g, (mark, name) => (smListed.has(name) ? mark : ''));
}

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
  ...INSTRUMENTS,
  SYSTEM_MAP,
];

export function fixtureHtml(component, side) {
  return component.specimens?.[side] ?? component.parts.map((part) => part[side] ?? '').join('');
}

export { COMPONENTS, THEMES };
