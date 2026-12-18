import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {resolve, sep, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2',
  '.xml':'application/xml','.txt':'text/plain'};

// Local preview only. The live site uses Netlify's language and GeoIP conditions.
const rules = (await readFile(resolve(root,'_redirects'),'utf8')).split(/\r?\n/)
  .filter(line => line.startsWith('/')).map(line => line.split(/\s+/));
const routes = rules.filter(([, , status]) => status.endsWith('!'));
const errorLocales = new Set(rules.filter(([, , status]) => status === '404').map(([path]) => path.split('/')[1]));
function destination(req, url) {
  const path = url.pathname.replace(/\/$/, '') || '/';
  const preferred = (req.headers['accept-language'] || '').split(/[-,;]/)[0].toLowerCase();
  const country = (process.env.PREVIEW_COUNTRY || '').toUpperCase();
  for (const [from, to, status, condition] of routes) {
    if (from.endsWith('/*') ? !path.startsWith(from.slice(0, -1)) : path !== (from.replace(/\/$/, '') || '/')) continue;
    if (condition) {
      const [kind, codes] = condition.split('=');
      if (!codes.split(',').includes(kind === 'Language' ? preferred : country)) continue;
    }
    return [parseInt(status, 10), to.replace(':splat', () => url.pathname.slice(from.length - 1)) + url.search];
  }
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const redirect = destination(req, url);
  res.setHeader('Cache-Control', 'no-store');
  if (redirect) return res.writeHead(redirect[0], { Location: redirect[1] }).end();
  try {
    let path = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!path.startsWith(root) && path + sep !== root) throw Error();
    if ((await stat(path)).isDirectory()) path = resolve(path, 'index.html');
    const bytes = await readFile(path);
    res.writeHead(200, {'Content-Type': types[extname(path)] || 'application/octet-stream'}).end(bytes);
  } catch {
    const prefix = url.pathname.split('/')[1];
    const locale = errorLocales.has(prefix) ? prefix : 'en';
    res.writeHead(404, {'Content-Type': types['.html']}).end(await readFile(resolve(root, locale, '404.html')));
  }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8798);
  server.listen(port, '127.0.0.1', () => console.log('Pupwell preview: http://127.0.0.1:' + port + '/'));
}
