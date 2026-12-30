/** Runs the API on this computer: `npm run api`. Vercel uses api/index.mjs instead. */
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { handle } from './app.mjs';

const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  const aborted = new AbortController();
  res.on('close', () => aborted.abort());
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const response = await handle(
    new Request(`http://localhost:${port}${req.url}`, {
      method: req.method,
      headers: Object.fromEntries(
        Object.entries(req.headers).map(([k, v]) => [k, String(v)]),
      ),
      body: hasBody ? Readable.toWeb(req) : undefined,
      duplex: 'half',
      signal: aborted.signal,
    }),
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, () =>
  console.log(`Manonym API on http://localhost:${port}/api`),
);
