'use strict';

// Where the site is served from: / unless EVA_BASE_PATH says otherwise, as the
// GitHub Pages build does (/eva-ui/). Vite's base and Ember's rootURL both read
// it, and app code gets it as import.meta.env.BASE_URL.
const path = (process.env.EVA_BASE_PATH ?? '').replace(/^\/+|\/+$/g, '');

module.exports = path ? `/${path}/` : '/';
