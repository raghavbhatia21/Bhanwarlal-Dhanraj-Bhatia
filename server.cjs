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
          res.end('Error: dist/index.html not found. Please build the project.');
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

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`[NOTICE] Port ${PORT} is currently in use. Trying port ${PORT + 1}...`);
    server.listen(PORT + 1, '0.0.0.0');
  } else {
    console.error('[ERROR] Server encountered an error:', err);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('====================================================================');
  console.log('  BHANWARLAL DHANRAJ BHATIA - INVENTORY SYSTEM');
  console.log(`  Local Server running at: http://localhost:${server.address().port}`);
  console.log('====================================================================');
  console.log('  Press Ctrl + C in this window to stop.');
  console.log('');
});

