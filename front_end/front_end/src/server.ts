import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.set('trust proxy', true);
const angularApp = new AngularNodeAppEngine();

/**
 * Example Express Rest API endpoints can be defined here.
 * Uncomment and define endpoints as necessary.
 *
 * Example:
 * ```ts
 * app.get('/api/{*splat}', (req, res) => {
 *   // Handle API request
 * });
 * ```
 */

/**
 * Proxy /api vers le back (variable d'environnement API_URL, ex. https://mon-api.onrender.com).
 * Le navigateur et le rendu serveur appellent donc toujours /api sur le même domaine.
 */
const API_URL = (process.env['API_URL'] || 'http://localhost:3000').replace(/\/$/, '');
app.use('/api', async (req, res) => {
  try {
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const r = await fetch(API_URL + req.originalUrl, {
      method: req.method,
      headers: { 'content-type': req.headers['content-type'] || 'application/json', 'x-forwarded-for': String(req.headers['x-forwarded-for'] || req.ip || '') },
      body: hasBody ? (req as unknown as BodyInit) : undefined,
      ...(hasBody ? { duplex: 'half' } : {}),
    } as RequestInit);
    res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.status(502).json({ error: 'API injoignable' });
  }
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
