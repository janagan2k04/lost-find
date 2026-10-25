import { createProductionApp } from './main';

/** Local development server (`npm run dev`), using the values in apps/api/.env. */
const port = Number(process.env.PORT ?? 3000);

createProductionApp().listen(port, () => {
  console.log(`Lost Find API on http://localhost:${port}/api/v1/health`);
});
