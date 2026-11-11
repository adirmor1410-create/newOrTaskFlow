const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
// @ts-ignore
const { DatabaseSync } = require('node:sqlite');
const { spawn, exec } = require('node:child_process');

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
let rawPath = process.env.TASKBOARD_DATA_PATH || 'taskboard.db';
if (rawPath.endsWith('.json')) {
  rawPath = rawPath.replace(/\.json$/i, '.db');
} else if (!rawPath.endsWith('.db') && !rawPath.endsWith('.sqlite')) {
  rawPath = rawPath + '.db';
}
const dbFile = path.isAbsolute(rawPath) ? rawPath : path.resolve(ROOT_DIR, rawPath);

// On-demand SQLite handle to avoid locking
function withSqlite(fn) {
  const dir = path.dirname(dbFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(dbFile);
  try {
    db.exec('PRAGMA busy_timeout = 5000;');
    db.exec('PRAGMA journal_mode = DELETE;');
    return fn(db);
  } finally {
    try {
      db.close();
    } catch (e) {
      console.error('[TaskBoard SQLite] Error closing handle:', e);
    }
  }
}

function initTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT,
      display_name TEXT,
      role TEXT,
      computer_username TEXT,
      is_active INTEGER,
      data TEXT,
      updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY,
      name TEXT,
      color TEXT,
      data TEXT,
      updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY,
      team_id INTEGER,
      name TEXT,
      key TEXT,
      data TEXT,
      updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS columns (
      id INTEGER PRIMARY KEY,
      project_id INTEGER,
      name TEXT,
      sort_order INTEGER,
      data TEXT,
      updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,
      project_id INTEGER,
      column_id INTEGER,
      title TEXT,
      status TEXT,
      priority TEXT,
      assignee_id INTEGER,
      data TEXT,
      updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS versions (
      id INTEGER PRIMARY KEY,
      name TEXT,
      status TEXT,
      data TEXT,
      updated_at TEXT
    );
  `);
}

function saveSnapshot(db, payload) {
  initTables(db);
  const now = new Date().toISOString();
  const kvStmt = db.prepare('INSERT OR REPLACE INTO kv_store (key, value, updated_at) VALUES (?, ?, ?)');

  db.exec('BEGIN IMMEDIATE TRANSACTION;');
  try {
    if (Array.isArray(payload.users)) {
      kvStmt.run('users', JSON.stringify(payload.users), now);
      db.exec('DELETE FROM users;');
      const userStmt = db.prepare(`
        INSERT OR REPLACE INTO users (id, username, display_name, role, computer_username, is_active, data, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const u of payload.users) {
        userStmt.run(
          u.id,
          u.username || u.name || '',
          u.name || u.display_name || '',
          u.role || 'USER',
          u.computer_username || u.computerUsername || '',
          u.is_active !== false ? 1 : 0,
          JSON.stringify(u),
          now
        );
      }
    }

    if (Array.isArray(payload.teams)) {
      kvStmt.run('teams', JSON.stringify(payload.teams), now);
      db.exec('DELETE FROM teams;');
      const teamStmt = db.prepare(`
        INSERT OR REPLACE INTO teams (id, name, color, data, updated_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const t of payload.teams) {
        teamStmt.run(t.id, t.name || '', t.color || '', JSON.stringify(t), now);
      }
    }

    if (Array.isArray(payload.projects)) {
      kvStmt.run('projects', JSON.stringify(payload.projects), now);
      db.exec('DELETE FROM projects;');
      const projStmt = db.prepare(`
        INSERT OR REPLACE INTO projects (id, team_id, name, key, data, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const p of payload.projects) {
        projStmt.run(p.id, p.team_id || p.teamId || 1, p.name || '', p.key || '', JSON.stringify(p), now);
      }
    }

    if (Array.isArray(payload.columns)) {
      kvStmt.run('columns', JSON.stringify(payload.columns), now);
      db.exec('DELETE FROM columns;');
      const colStmt = db.prepare(`
        INSERT OR REPLACE INTO columns (id, project_id, name, sort_order, data, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const c of payload.columns) {
        colStmt.run(c.id, c.project_id || c.projectId || 1, c.name || '', c.sort_order || 0, JSON.stringify(c), now);
      }
    }

    if (Array.isArray(payload.tasks)) {
      kvStmt.run('tasks', JSON.stringify(payload.tasks), now);
      db.exec('DELETE FROM tasks;');
      const taskStmt = db.prepare(`
        INSERT OR REPLACE INTO tasks (id, project_id, column_id, title, status, priority, assignee_id, data, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const tk of payload.tasks) {
        taskStmt.run(
          tk.id,
          tk.project_id || tk.projectId || 1,
          tk.column_id || tk.columnId || 1,
          tk.title || '',
          tk.status || '',
          tk.priority || 'MEDIUM',
          tk.assignee_id || tk.assigneeId || null,
          JSON.stringify(tk),
          now
        );
      }
    }

    if (Array.isArray(payload.versions)) {
      kvStmt.run('versions', JSON.stringify(payload.versions), now);
      db.exec('DELETE FROM versions;');
      const verStmt = db.prepare(`
        INSERT OR REPLACE INTO versions (id, name, status, data, updated_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const v of payload.versions) {
        verStmt.run(v.id, v.name || '', v.status || 'UNRELEASED', JSON.stringify(v), now);
      }
    }

    kvStmt.run('updatedAt', JSON.stringify(now), now);
    db.exec('COMMIT;');
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch (e) {}
    throw err;
  }
}

function readSnapshot(db) {
  initTables(db);
  const rows = db.prepare('SELECT key, value FROM kv_store').all();
  if (!rows || rows.length === 0) return null;
  const result = {};
  for (const r of rows) {
    try {
      result[r.key] = JSON.parse(r.value);
    } catch (e) {
      result[r.key] = r.value;
    }
  }
  return result;
}

// Check auto-migration from legacy DB or JSON on startup
try {
  const legacyJsonPath = path.resolve(ROOT_DIR, 'taskboard-data.json');
  const legacyDbCandidate = path.resolve(ROOT_DIR, 'kanban.db');
  let needsLegacyDbMigration = false;
  let legacySource = '';

  if (fs.existsSync(dbFile) && fs.statSync(dbFile).size > 0) {
    withSqlite((db) => {
      const tableRows = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
      const names = new Set(tableRows.map((r) => r.name));
      let hasKvRows = false;
      if (names.has('kv_store')) {
        try {
          const countRow = db.prepare('SELECT count(*) as cnt FROM kv_store').get();
          hasKvRows = countRow && countRow.cnt > 0;
        } catch (e) {}
      }
      const isLegacy = names.has('workflow_columns') || (names.has('tasks') && db.prepare('PRAGMA table_info(tasks)').all().some((c) => c.name === 'jira_name'));
      if (!hasKvRows && isLegacy) {
        needsLegacyDbMigration = true;
      }
    });

    if (needsLegacyDbMigration) {
      const tempOld = path.resolve(ROOT_DIR, `temp-legacy-${Date.now()}.db`);
      fs.copyFileSync(dbFile, tempOld);
      legacySource = tempOld;
    }
  } else if (fs.existsSync(legacyDbCandidate)) {
    needsLegacyDbMigration = true;
    legacySource = legacyDbCandidate;
  }

  if (needsLegacyDbMigration && legacySource) {
    console.log(`[TaskBoard] Auto-detected legacy DB at ${legacySource}. Running migration...`);
    const { runMigration } = require('./import-legacy-db.cjs');
    runMigration(legacySource, dbFile);
    if (legacySource.includes('temp-legacy-')) {
      try { fs.unlinkSync(legacySource); } catch (e) {}
    }
  } else if (fs.existsSync(legacyJsonPath) && (!fs.existsSync(dbFile) || fs.statSync(dbFile).size === 0)) {
    const rawJson = fs.readFileSync(legacyJsonPath, 'utf-8');
    const parsed = JSON.parse(rawJson);
    withSqlite((db) => saveSnapshot(db, parsed));
    console.log(`[TaskBoard] Migrated data from ${legacyJsonPath} to ${dbFile}`);
  }
} catch (e) {
  console.warn('[TaskBoard] Migration check notice:', e);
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
    try {
      if (fs.existsSync(dbFile)) {
        const data = withSqlite((db) => readSnapshot(db));
        if (data) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
          return;
        }
      }
    } catch (e) {
      console.error('[TaskBoard SQLite] Error reading database:', e);
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({}));
    return;
  }

  // API 3: /api/storage (POST)
  if (urlPath === '/api/storage' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        withSqlite((db) => saveSnapshot(db, payload));
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: true, engine: 'sqlite', filePath: dbFile }));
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

  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);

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
