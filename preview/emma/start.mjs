// Run with node preview/emma/start.mjs alongside the main preview on 8081.
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('.', import.meta.url));
const project = fileURLToPath(new URL('../../', import.meta.url));
const previewProducts = new Set(['/ai-agent', '/ai-webstore-suite']);
const server = await createServer({
  configFile: false,
  root,
  publicDir: project + 'public',
  resolve: { alias: { '@': project, 'next/image': project + 'node_modules/vinext/dist/shims/image.js' } },
  define: { 'process.env.__VINEXT_IMAGE_UNOPTIMIZED': '"true"' },
  server: { host: '::', port: 8082, strictPort: true, fs: { allow: [project] } },
  plugins: [react(), {
    name: 'existing-site-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost:8082');
        const pathname = url.pathname.replace(/\/$/, '') || '/';
        if (req.headers.accept?.includes('text/html') && (pathname === '/' || previewProducts.has(pathname))) {
          if (url.pathname !== pathname) {
            res.writeHead(302, { Location: pathname + url.search });
            res.end();
            return;
          }
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          next();
          return;
        }
        // Other pages belong to the original app, including its account flow.
        if (req.headers.accept?.includes('text/html') && /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?(?:\?|$)/i.test(req.url)) {
          res.writeHead(302, { Location: 'http://localhost:8081' + req.url });
          res.end();
          return;
        }
        next();
      });
    },
  }],
});
await server.listen();
server.printUrls();
