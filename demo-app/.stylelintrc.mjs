export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Tailwind v4 at-rules, which stylelint does not know
    'at-rule-no-unknown': [true, { ignoreAtRules: ['plugin', 'source'] }],
    // Tailwind resolves `@import "pkg"` itself and does not take the url() form
    'import-notation': 'string',
    // `@plugin "daisyui"` must come before the imports that override it
    'no-invalid-position-at-import-rule': [true, { ignoreAtRules: ['plugin'] }],
  },
};
