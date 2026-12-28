import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distPublic = path.join(root, 'dist', 'public');
const indexHtml = path.join(distPublic, 'index.html');

if (fs.existsSync(indexHtml)) {
  // GitHub Pages serves 404.html for unknown paths; serving the SPA shell lets React Router
  // handle deep links like /settings directly after a refresh on a static host.
  fs.copyFileSync(indexHtml, path.join(distPublic, '404.html'));
  console.log('Created dist/public/404.html for SPA deep-link routing.');
} else {
  throw new Error('dist/public/index.html not found; run vite build first.');
}
