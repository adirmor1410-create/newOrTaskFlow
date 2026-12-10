const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
// @ts-ignore
const { DatabaseSync } = require('node:sqlite');
const { spawn, exec } = require('node:child_process');
const { readSnapshot, saveSnapshot } = require('./db-adapter.cjs');

const PORT = process.env.PORT || 5173;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT_DIR = __dirname;
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

// Detect OS username
let detectedUsername = 'adir7';
try {
  detectedUsername = os.userInfo().username || process.env.USERNAME || process.env.USER || 'adir7';
} catch (e) {
  detectedUsername = process.env.USERNAME || process.env.USER || 'adir7';
}

// Database file path
let rawPath = process.env.TASKBOARD_DATA_PATH || 'data/taskboard.db';
if (rawPath.endsWith('.json')) {
  rawPath = rawPath.replace(/\.json$/i, '.db');
} else if (!rawPath.endsWith('.db') && !rawPath.endsWith('.sqlite')) {
  rawPath = rawPath + '.db';
}
const dbFile = path.isAbsolute(rawPath) ? rawPath : path.resolve(ROOT_DIR, rawPath);

// On-demand SQLite handle to avoid locking and respect legacy journal_mode (e.g. WAL)
function withSqlite(fn, options = {}) {
  const dir = path.dirname(dbFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(dbFile);
  try {
    db.exec('PRAGMA busy_timeout = 10000;');
    if (options.write) {
      // Preserve WAL if the legacy application already configured WAL; never force journal switches on reads
      const row = db.prepare('PRAGMA journal_mode;').get();
      const currentMode = String(row?.journal_mode || '').toLowerCase();
      if (currentMode && currentMode !== 'wal' && currentMode !== 'delete') {
        db.exec('PRAGMA journal_mode = DELETE;');
      }
    }
    return fn(db);
  } finally {
    try {
      db.close();
    } catch (e) {
      console.error('[TaskBoard SQLite] Error closing handle:', e);
    }
  }
}

// Seed from taskboard-data.json only if DB file does not exist or is empty
try {
  const legacyJsonPath = fs.existsSync(path.resolve(ROOT_DIR, 'data', 'taskboard-data.json'))
    ? path.resolve(ROOT_DIR, 'data', 'taskboard-data.json')
    : path.resolve(ROOT_DIR, 'taskboard-data.json');
  if (fs.existsSync(legacyJsonPath) && (!fs.existsSync(dbFile) || fs.statSync(dbFile).size === 0)) {
    const rawJson = fs.readFileSync(legacyJsonPath, 'utf-8');
    const parsed = JSON.parse(rawJson);
    withSqlite((db) => saveSnapshot(db, parsed, { isFullReset: true }, dbFile), { write: true });
    console.log(`[TaskBoard] Seeded DB from ${legacyJsonPath} to ${dbFile}`);
  }
} catch (e) {
  console.warn('[TaskBoard] Initial seed notice:', e);
}

// MIME types dictionary
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.map': 'application/json',
};

// HTTP Server
const server = http.createServer(async (req, res) => {
  // CORS & Security headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const urlPath = req.url.split('?')[0];

  // API 1: /api/storage-info
  if (urlPath === '/api/storage-info' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        engine: 'sqlite',
        filePath: dbFile,
        exists: fs.existsSync(dbFile),
        size: fs.existsSync(dbFile) ? fs.statSync(dbFile).size : 0,
      })
    );
    return;
  }

  // API 2: /api/storage (GET)
  if (urlPath === '/api/storage' && req.method === 'GET') {
    if (!fs.existsSync(dbFile) || fs.statSync(dbFile).size === 0) {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ empty: true }));
      return;
    }
    try {
      const data = withSqlite((db) => readSnapshot(db));
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data || { empty: true }));
      return;
    } catch (e) {
      console.error('[TaskBoard SQLite] Error reading database:', e);
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Database temporarily busy or unreadable', details: String(e) }));
      return;
    }
  }

  // API 3: /api/storage (POST)
  if (urlPath === '/api/storage' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const result = withSqlite(
          (db) => saveSnapshot(db, payload, payload._syncMeta || null, dbFile),
          { write: true }
        );
        const updatedAt = typeof result === 'string' ? result : result.updatedAt;
        const snapshot = typeof result === 'object' && result ? result.snapshot : null;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: true, engine: 'sqlite', filePath: dbFile, updatedAt, snapshot }));
      } catch (err) {
        console.error('[TaskBoard SQLite] Error writing to database:', err);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: String(err) }));
      }
    });
    return;
  }

  // API 4: /api/shutdown (POST)
  if (urlPath === '/api/shutdown' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      let payload = {};
      try { payload = JSON.parse(body); } catch (e) {}
      const seconds = Number(payload.restartAfterSeconds) || 0;

      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        success: true,
        restartAfterSeconds: seconds > 0 ? seconds : null,
        message: seconds > 0 ? `השרת נסגר ויופעל מחדש אוטומטית בעוד ${Math.round(seconds / 60)} דקות` : 'השרת נסגר בהצלחה'
      }));

      console.log('[TaskBoard] Server shutting down as requested by Admin...');
      setTimeout(() => { process.exit(0); }, 300);
    });
    return;
  }

  // Static File Serving from dist/
  if (!fs.existsSync(DIST_DIR)) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<h1>שגיאה: תיקיית dist/ אינה קיימת. יש להריץ npm run build</h1>');
    return;
  }

  let decodedPath = urlPath;
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch (e) {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }

  const relativeUrl = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^[/\\]+/, '');
  let filePath = path.resolve(DIST_DIR, relativeUrl);

  // Prevent path traversal outside DIST_DIR
  if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  // Check if static file exists
  let stat = null;
  try {
    if (fs.existsSync(filePath)) {
      stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
      }
    }
  } catch (e) {}

  // SPA Fallback: if not found, serve index.html
  if (!stat) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  try {
    if (ext === '.html') {
      let html = fs.readFileSync(filePath, 'utf8');
      // Inject OS Username and storage path directly into frontend
      const injection = `
<script>
  window.__DETECTED_OS_USERNAME__ = ${JSON.stringify(detectedUsername)};
  window.__CONFIGURED_DATA_PATH__ = ${JSON.stringify(dbFile)};
</script>`;
      html = html.replace('</head>', `${injection}\n</head>`);
      res.setHeader('Content-Type', contentType);
      res.end(html);
    } else {
      res.setHeader('Content-Type', contentType);
      // Cache assets for 1 day
      if (urlPath.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
      }
      const stream = fs.createReadStream(filePath);
      stream.pipe(res);
    }
  } catch (readErr) {
    res.statusCode = 404;
    res.end('Not Found');
  }
});

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}/`;
  console.log('=========================================================================');
  console.log('        TaskBoard Mador Or - Production Server');
  console.log('=========================================================================');
  console.log(` Server active on: ${url}`);
  console.log(` SQLite Database:  ${dbFile}`);
  console.log(` Computer User:    ${detectedUsername}`);
  console.log('=========================================================================');

  // Open default browser on startup if requested (e.g. from executable)
  if (process.argv.includes('--open') || process.env.AUTO_OPEN_BROWSER === '1') {
    const startCmd = process.platform === 'win32' ? `start "" "${url}"` : `xdg-open "${url}"`;
    exec(startCmd, () => {});
  }
});

// Graceful termination handling
process.on('SIGINT', () => {
  console.log('\n[TaskBoard] Stopping server...');
  server.close(() => process.exit(0));
});
process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
