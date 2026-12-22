export default {
  extends: 'recommended',
  overrides: [
    {
      files: ['tests/**'],
      rules: {
        // rendering tests size their containers and set Eva CSS variables inline
        'no-inline-styles': false,
      },
    },
  ],
};
