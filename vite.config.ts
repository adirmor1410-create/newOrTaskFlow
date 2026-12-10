import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: any;

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  let detectedUsername = 'adir7';
  try {
    // @ts-ignore
    const os = await import('node:os');
    detectedUsername = os.userInfo().username || env.USERNAME || process.env.USERNAME || env.USER || 'adir7';
  } catch (e) {
    detectedUsername = env.USERNAME || process.env.USERNAME || env.USER || 'adir7';
  }

  // Resolve SQLite Database file path
  let rawPath = env.TASKBOARD_DATA_PATH || env.VITE_DATA_PATH || process.env.TASKBOARD_DATA_PATH || 'data/taskboard.db';
  if (rawPath.endsWith('.json')) {
    rawPath = rawPath.replace(/\.json$/i, '.db');
  } else if (!rawPath.endsWith('.db') && !rawPath.endsWith('.sqlite')) {
    rawPath = rawPath + '.db';
  }

  // @ts-ignore
  const path = await import('node:path');
  // @ts-ignore
  const fs = await import('node:fs');
  // @ts-ignore
  const { DatabaseSync } = await import('node:sqlite');
  // @ts-ignore
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const { readSnapshot, saveSnapshot } = require('./db-adapter.cjs');

  const dbFile = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);

  /**
   * Helper function: opens the SQLite database file ON DEMAND for each read or write,
   * executes the operation, and IMMEDIATELY closes the connection in a finally block.
   * Respects existing WAL mode if a legacy server uses WAL, and never mutates journal_mode on reads.
   */
  function withSqlite<T>(fn: (db: any) => T, options: { write?: boolean } = {}): T {
    const dir = path.dirname(dbFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const db = new DatabaseSync(dbFile);
    try {
      db.exec('PRAGMA busy_timeout = 10000;');
      if (options.write) {
        const row = db.prepare('PRAGMA journal_mode;').get() as any;
        const currentMode = String(row?.journal_mode || '').toLowerCase();
        if (currentMode && currentMode !== 'wal' && currentMode !== 'delete') {
          db.exec('PRAGMA journal_mode = DELETE;');
        }
      }
      return fn(db);
    } finally {
      try {
        db.close();
      } catch (closeErr) {
        console.error('[TaskBoard SQLite] Error closing database handle:', closeErr);
      }
    }
  }

  // Seed from taskboard-data.json only if DB file does not exist or is empty
  try {
    const legacyJsonPath = fs.existsSync(path.resolve(process.cwd(), 'data', 'taskboard-data.json'))
      ? path.resolve(process.cwd(), 'data', 'taskboard-data.json')
      : path.resolve(process.cwd(), 'taskboard-data.json');
    if (fs.existsSync(legacyJsonPath) && (!fs.existsSync(dbFile) || fs.statSync(dbFile).size === 0)) {
      const rawJson = fs.readFileSync(legacyJsonPath, 'utf-8');
      const parsedJson = JSON.parse(rawJson);
      withSqlite(
        (db) => {
          saveSnapshot(db, parsedJson, { isFullReset: true }, dbFile);
        },
        { write: true }
      );
      console.log(`[TaskBoard SQLite] Seeded DB from ${legacyJsonPath} to ${dbFile}`);
    }
  } catch (migErr) {
    console.warn('[TaskBoard SQLite] Initial seed notice:', migErr);
  }

  function sqliteStoragePlugin() {
    return {
      name: 'vite-sqlite-storage-plugin',
      configureServer(server: any) {
        server.middlewares.use(async (req: any, res: any, next: any) => {
          if (req.url === '/api/storage-info' && req.method === 'GET') {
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

          if (req.url === '/api/storage' && req.method === 'GET') {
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

          if (req.url === '/api/storage' && req.method === 'POST') {
            let body = '';
            req.on('data', (chunk: any) => {
              body += chunk;
            });
            req.on('end', async () => {
              try {
                const payload = JSON.parse(body);
                const result: any = withSqlite(
                  (db) => saveSnapshot(db, payload, payload._syncMeta || null, dbFile),
                  { write: true }
                );
                const updatedAt = typeof result === 'string' ? result : result.updatedAt;
                const snapshot = typeof result === 'object' && result ? result.snapshot : null;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true, engine: 'sqlite', filePath: dbFile, updatedAt, snapshot }));
              } catch (err: any) {
                console.error('[TaskBoard SQLite] Error writing to database:', err);
                res.statusCode = 500;
                res.end(JSON.stringify({ error: String(err) }));
              }
            });
            return;
          }

          if (req.url === '/api/shutdown' && req.method === 'POST') {
            let body = '';
            req.on('data', (chunk: any) => {
              body += chunk;
            });
            req.on('end', async () => {
              let payload: any = {};
              try {
                payload = JSON.parse(body);
              } catch (e) {}
              const seconds = Number(payload.restartAfterSeconds) || 0;

              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: true,
                  restartAfterSeconds: seconds > 0 ? seconds : null,
                  message:
                    seconds > 0
                      ? `השרת נסגר ויופעל מחדש אוטומטית בעוד ${Math.round(seconds / 60)} דקות`
                      : 'השרת נסגר בהצלחה',
                })
              );

              if (seconds > 0) {
                console.log(`[TaskBoard] Scheduled auto-restart in ${seconds}s (${Math.round(seconds / 60)}m)...`);
                // @ts-ignore
                const { spawn } = await import('node:child_process');
                const projectDir = process.cwd();
                const psCmd = `Start-Sleep -Seconds ${seconds}; Set-Location -LiteralPath '${projectDir.replace(/'/g, "''")}'; Start-Process -FilePath 'cmd.exe' -ArgumentList '/c scripts\\start-taskboard.bat'`;
                spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Minimized', '-Command', psCmd], {
                  detached: true,
                  stdio: 'ignore',
                }).unref();
              }

              console.log('[TaskBoard] Closing server for everyone...');
              setTimeout(() => {
                process.exit(0);
              }, 300);
            });
            return;
          }

          next();
        });
      },
    };
  }

  return {
    plugins: [react(), sqliteStoragePlugin()],
    define: {
      __DETECTED_OS_USERNAME__: JSON.stringify(detectedUsername),
      __CONFIGURED_DATA_PATH__: JSON.stringify(dbFile),
    },
    server: {
      proxy: { '/api/v1': 'http://127.0.0.1:3000' },
    },
  };
});
