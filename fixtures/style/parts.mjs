// Markup for the local style check. Each part is the reference element
// (Eva class names, reference/evangelion-react/styles) and the demo element
// (daisyUI class names). Same text on both sides. Add a component by appending
// to COMPONENTS; then run `pnpm check:styles <name> --update`.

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
];

export { COMPONENTS, THEMES };
