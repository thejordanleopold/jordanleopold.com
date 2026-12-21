// Dependency-free loopback preview with byte-range support for video seeking.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const port = Number(process.argv[2] || 8002);
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.jpg':'image/jpeg', '.png':'image/png', '.mp4':'video/mp4', '.woff2':'font/woff2'
};
http.createServer((req, res) => {
  function fail(status) { res.writeHead(status); res.end(); }
  if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
  const route = req.url.split('?')[0];
  if (!/^\/[\w./-]*$/.test(route) || route.includes('..')) return fail(404);
  const file = path.join(__dirname, route === '/' ? 'index.html' : route);
  const type = types[path.extname(file)];
  const stat = fs.statSync(file, {throwIfNoEntry:false});
  if (!type || !stat?.isFile()) return fail(404);
  const size = stat.size;
  let start = 0, end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  res.setHeader('Accept-Ranges','bytes');
  if (range) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else start = Math.max(0, size - Number(range[2]));
    if (start > end) {
      res.setHeader('Content-Range','bytes */' + size);
      return fail(416);
    }
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  }
  res.writeHead(range ? 206 : 200, {'Content-Type':type, 'Content-Length':end-start+1, 'Cache-Control':'no-cache'});
  if (req.method === 'HEAD') return res.end();
  const stream = fs.createReadStream(file, {start,end});
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
