// The Vercel function. `npm run build` bundles src/vercel.ts into dist/ first; every request
// is rewritten here (vercel.json) and Express does the routing.
export { default } from '../dist/index.mjs';
