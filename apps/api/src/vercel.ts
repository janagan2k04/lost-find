import { createProductionApp } from './main';

/**
 * Entry point bundled for Vercel. An Express app is a (req, res) handler, so the function
 * exports it directly. It is created once per function instance and reused across requests.
 */
export default createProductionApp();
