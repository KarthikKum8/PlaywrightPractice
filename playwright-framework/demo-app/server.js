// Tiny static server for the practice shop the sample tests run against.
// Delete demo-app/ once BASE_URL points at your real application.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 4173;
const PUBLIC_DIR = path.join(__dirname, 'public');
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

http
  .createServer((req, res) => {
    const urlPath = new URL(req.url, `http://${req.headers.host}`).pathname;
    const relative = urlPath === '/' ? 'index.html' : urlPath.slice(1);
    const filePath = path.resolve(PUBLIC_DIR, relative);

    if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404).end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': CONTENT_TYPES[path.extname(filePath)] || 'application/octet-stream' });
      res.end(content);
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Demo app running at http://127.0.0.1:${PORT}`));
