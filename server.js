// Lightweight, zero-dependency static server for Bhanwarlal Dhanraj Bhatia Inventory
// Runs instantly with built-in Node.js modules without requiring npm install or node_modules!

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5173;
const DIST = path.join(__dirname, 'dist');

const MIME = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/' || !path.extname(reqPath)) {
    reqPath = '/index.html';
  }
  const filePath = path.join(DIST, reqPath);
  
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Single-Page Application (SPA) fallback to index.html
      fs.readFile(path.join(DIST, 'index.html'), (err2, fallback) => {
        if (err2) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Error: dist/index.html not found. Please run npm run build.');
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
          res.end(fallback);
        }
      });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('====================================================================');
  console.log('  Bhanwarlal Dhanraj Bhatia - Inventory Management System');
  console.log(`  Local Server running at: http://localhost:${PORT}`);
  console.log('====================================================================');
  console.log('  Press Ctrl + C to stop the server.');
  console.log('');
});

