// Bundles the API for Vercel into dist/index.mjs.
//
// @lostfind/shared ships TypeScript source, which Vercel's Node runtime can't load from
// node_modules, so it is bundled in (along with the generated Prisma client). Every other
// dependency stays external and is loaded from node_modules at run time.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const external = Object.keys(pkg.dependencies).filter((name) => name !== '@lostfind/shared');

await build({
  entryPoints: ['src/vercel.ts'],
  outfile: 'dist/index.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
  external: [...external, ...external.map((name) => `${name}/*`)],
  logLevel: 'info',
});
