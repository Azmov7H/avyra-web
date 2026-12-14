import http from 'node:http';
const DELAY = Number(process.env.DELAY_MS ?? 4000);
http.createServer((req, res) => {
  setTimeout(() => {
    const upstream = http.request({ host: '127.0.0.1', port: 5001, path: req.url, method: req.method, headers: req.headers }, (up) => {
      res.writeHead(up.statusCode ?? 500, up.headers);
      up.pipe(res);
    });
    upstream.on('error', () => { res.writeHead(502); res.end('{}'); });
    req.pipe(upstream);
  }, DELAY);
}).listen(5002, () => console.log('slow proxy on 5002'));
