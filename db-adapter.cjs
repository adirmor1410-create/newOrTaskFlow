const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const CANONICAL_COLS = [
  { suffix: 1, name: 'לביצוע', color: '#64748B', sort_order: 1, dbStatus: 'not_started' },
  { suffix: 2, name: 'בדיקות קוואס', color: '#0284C7', sort_order: 2, dbStatus: 'qa_kvas' },
  { suffix: 3, name: 'בדיקות שילובים', color: '#7C3AED', sort_order: 3, dbStatus: 'qa_integrations' },
  { suffix: 4, name: 'הושלם', color: '#16A34A', sort_order: 4, dbStatus: 'done' },
  { suffix: 5, name: 'תקלה', color: '#DC2626', sort_order: 5, dbStatus: 'issue' },
  { suffix: 6, name: 'בוטל', color: '#94A3B8', sort_order: 6, dbStatus: 'cancelled' },
];

const DEFAULT_TAGS = [
  { id: 1, name: 'UI / Frontend', color: '#3B82F6' },
  { id: 2, name: 'Backend & Infrastructure', color: '#10B981' },
  { id: 3, name: 'QA & Testing', color: '#F59E0B' },
  { id: 4, name: 'RTL Support', color: '#8B5CF6' },
  { id: 5, name: 'Security & Auth', color: '#EF4444' },
  { id: 6, name: 'Performance', color: '#EC4899' },
];

const ROLE_LABELS = {
  ADMIN: 'מנהל מערכת',
  TEAM_LEAD: 'ראש צוות',
  USER: 'חבר צוות',
};

/**
 * Formats timestamps as "YYYY-MM-DD HH:MM:SS.ffffff" so both legacy Python/SQLAlchemy
 * DateTime columns and JavaScript Date parsers read them without errors.
 */
function toSqliteDateTime(val, fallbackNow = null) {
  if (!val) {
    return fallbackNow || formatDateToSqlite(new Date());
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{6}$/.test(str)) {
    return str;
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(str)) {
    const [base, frac = ''] = str.split('.');
    return `${base}.${(frac + '000000').slice(0, 6)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return `${str} 00:00:00.000000`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateToSqlite(parsed);
  }
  return fallbackNow || formatDateToSqlite(new Date());
}

function formatDateToSqlite(dateObj) {
  const iso = dateObj.toISOString(); // e.g. 2026-12-10T19:50:00.123Z
  const [datePart, timeWithZ] = iso.split('T');
  const cleanTime = timeWithZ.replace('Z', '');
  const [hms, ms = '000'] = cleanTime.split('.');
  return `${datePart} ${hms}.${(ms + '000000').slice(0, 6)}`;
}

function formatDateColumnValue(val, colType) {
  if (val === null || val === undefined || val === '') return null;
  const dateOnly = String(val).trim().split(' ')[0].split('T')[0];
  if (!dateOnly) return null;
  const upperType = String(colType || '').toUpperCase();
  if (upperType.includes('DATETIME') || upperType.includes('TIMESTAMP')) {
    return `${dateOnly} 00:00:00.000000`;
  }
  return dateOnly;
}

function mapPriorityToFrontend(p) {
  switch ((p || '').toLowerCase()) {
    case 'very_important':
    case 'critical':
      return 'CRITICAL';
    case 'important':
    case 'high':
      return 'HIGH';
    case 'medium':
      return 'MEDIUM';
    case 'not_important':
    case 'low':
    default:
      return 'LOW';
  }
}

function detectDbConventions(db) {
  const conventions = {
    useAltPriority: false, // true if DB uses critical/high/low instead of very_important/important/not_important
    kvasStatus: 'qa_kvas',
    integrationsStatus: 'qa_integrations',
    roleUppercase: false,
  };
  try {
    const pRows = db.prepare('SELECT DISTINCT priority FROM tasks WHERE priority IS NOT NULL LIMIT 30').all();
    const pSet = new Set(pRows.map((r) => String(r.priority).toLowerCase()));
    if (
      (pSet.has('critical') || pSet.has('high') || pSet.has('low')) &&
      !pSet.has('very_important') &&
      !pSet.has('important') &&
      !pSet.has('not_important')
    ) {
      conventions.useAltPriority = true;
    }
  } catch (e) {}

  try {
    const sRows = db.prepare('SELECT DISTINCT status FROM tasks WHERE status IS NOT NULL LIMIT 30').all();
    const sSet = new Set(sRows.map((r) => String(r.status).toLowerCase()));
    if (sSet.has('kvas_testing') && !sSet.has('qa_kvas')) {
      conventions.kvasStatus = 'kvas_testing';
    }
    if (sSet.has('integration_testing') && !sSet.has('qa_integrations')) {
      conventions.integrationsStatus = 'integration_testing';
    }
  } catch (e) {}

  try {
    const rRows = db.prepare('SELECT DISTINCT role FROM users WHERE role IS NOT NULL LIMIT 20').all();
    const rawRoles = rRows.map((r) => String(r.role));
    if (rawRoles.length > 0 && rawRoles.every((r) => r === r.toUpperCase() && r !== r.toLowerCase())) {
      conventions.roleUppercase = true;
    }
  } catch (e) {}

  return conventions;
}

function mapPriorityToDb(p, conventions) {
  const useAlt = conventions?.useAltPriority;
  switch ((p || '').toUpperCase()) {
    case 'CRITICAL':
      return useAlt ? 'critical' : 'very_important';
    case 'HIGH':
      return useAlt ? 'high' : 'important';
    case 'MEDIUM':
      return 'medium';
    case 'LOW':
    default:
      return useAlt ? 'low' : 'not_important';
  }
}

function mapStatusToColSuffix(st) {
  switch ((st || '').toLowerCase()) {
    case 'not_started':
    case 'לביצוע':
      return 1;
    case 'qa_kvas':
    case 'kvas_testing':
    case 'בדיקות קוואס':
      return 2;
    case 'qa_integrations':
    case 'integration_testing':
    case 'בדיקות שילובים':
      return 3;
    case 'done':
    case 'הושלם':
      return 4;
    case 'issue':
    case 'תקלה':
      return 5;
    case 'cancelled':
    case 'בוטל':
      return 6;
    default:
      return 1;
  }
}

function mapStatusToFrontend(st) {
  const suffix = mapStatusToColSuffix(st);
  return (CANONICAL_COLS.find((c) => c.suffix === suffix) || CANONICAL_COLS[0]).name;
}

function mapStatusToDb(st, conventions) {
  const suffix = mapStatusToColSuffix(st);
  if (suffix === 2 && conventions?.kvasStatus) return conventions.kvasStatus;
  if (suffix === 3 && conventions?.integrationsStatus) return conventions.integrationsStatus;
  return (CANONICAL_COLS.find((c) => c.suffix === suffix) || CANONICAL_COLS[0]).dbStatus;
}

function normalizeRoleToFrontend(role) {
  const upper = (role || 'USER').toUpperCase();
  if (upper === 'ADMIN') return 'ADMIN';
  if (upper === 'TEAM_LEAD') return 'TEAM_LEAD';
  return 'USER';
}

function normalizeRoleToDb(role, conventions) {
  const norm = normalizeRoleToFrontend(role);
  if (conventions?.roleUppercase) return norm;
  if (norm === 'ADMIN') return 'admin';
  if (norm === 'TEAM_LEAD') return 'team_lead';
  return 'user';
}

function getTableColumnInfo(db, tableName) {
  try {
    const rows = db.prepare(`PRAGMA table_info(${tableName})`).all();
    const map = new Map();
    for (const r of rows) {
      map.set(r.name, r);
    }
    return map;
  } catch (e) {
    return new Map();
  }
}

function getTableColumns(db, tableName) {
  return new Set(getTableColumnInfo(db, tableName).keys());
}

function getExistingTables(db) {
  try {
    const rows = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    return new Set(rows.map((r) => r.name));
  } catch (e) {
    return new Set();
  }
}

function ensureColumns(db, tableName, columns) {
  const existing = getTableColumns(db, tableName);
  for (const [col, def] of columns) {
    if (!existing.has(col)) {
      try {
        db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${col} ${def};`);
      } catch (e) {}
    }
  }
}

/**
 * Creates a one-time safety backup of an existing legacy DB before adding kv_store or new columns.
 */
function ensurePreCoexistBackup(db, dbFilePath) {
  if (!dbFilePath || !fs.existsSync(dbFilePath)) return;
  try {
    const stat = fs.statSync(dbFilePath);
    if (stat.size === 0) return;
    const tables = getExistingTables(db);
    if (tables.has('kv_store')) return; // Already initialized for coexistence

    const parsed = path.parse(dbFilePath);
    const primaryBackup = path.join(parsed.dir, `${parsed.name}.pre-coexist-backup${parsed.ext || '.db'}`);
    if (fs.existsSync(primaryBackup)) return;

    try {
      fs.copyFileSync(dbFilePath, primaryBackup);
      console.log(`[TaskBoard SQLite] Created pre-coexistence safety backup at: ${primaryBackup}`);
    } catch (copyErr) {
      // Fallback to local data/backups if shared folder restricts creating new files
      const fallbackDir = path.resolve(__dirname, 'data', 'backups');
      fs.mkdirSync(fallbackDir, { recursive: true });
      const fallbackBackup = path.join(fallbackDir, `${parsed.name}.pre-coexist-backup-${Date.now()}${parsed.ext || '.db'}`);
      fs.copyFileSync(dbFilePath, fallbackBackup);
      console.log(`[TaskBoard SQLite] Created local pre-coexistence safety backup at: ${fallbackBackup}`);
    }
  } catch (e) {
    console.warn('[TaskBoard SQLite] Pre-coexistence backup notice:', e.message || e);
  }
}

function initTables(db, dbFilePath = null) {
  ensurePreCoexistBackup(db, dbFilePath);

  // Additive-only schema initialization: never drops or alters existing legacy columns/constraints
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT,
      display_name TEXT,
      role TEXT,
      computer_username TEXT,
      email TEXT,
      created_at TEXT,
      is_active INTEGER
    );
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY,
      name TEXT,
      description TEXT,
      color TEXT,
      created_by_id INTEGER,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY,
      team_id INTEGER,
      name TEXT,
      key TEXT,
      description TEXT,
      color TEXT,
      created_by_id INTEGER,
      created_at TEXT,
      updated_at TEXT,
      is_active INTEGER
    );
    CREATE TABLE IF NOT EXISTS system_versions (
      id INTEGER PRIMARY KEY,
      name TEXT,
      release_date TEXT,
      description TEXT,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,
      project_id INTEGER,
      column_id INTEGER,
      team_id INTEGER,
      jira_name TEXT,
      target_version TEXT,
      title TEXT,
      description TEXT,
      priority TEXT,
      status TEXT,
      assignee_id INTEGER,
      creator_id INTEGER,
      due_date TEXT,
      order_index INTEGER,
      is_deleted INTEGER,
      created_at TEXT,
      updated_at TEXT,
      data TEXT
    );
    CREATE TABLE IF NOT EXISTS task_assignments (
      task_id INTEGER,
      user_id INTEGER
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY,
      task_id INTEGER,
      user_id INTEGER,
      content TEXT,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS task_history (
      id INTEGER PRIMARY KEY,
      task_id INTEGER,
      user_id INTEGER,
      user_display_name TEXT,
      action TEXT,
      old_value TEXT,
      new_value TEXT,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  ensureColumns(db, 'users', [
    ['computer_username', 'TEXT'],
    ['email', 'TEXT'],
    ['created_at', 'TEXT'],
    ['is_active', 'INTEGER'],
  ]);
  ensureColumns(db, 'teams', [
    ['description', 'TEXT'],
    ['color', 'TEXT'],
    ['created_by_id', 'INTEGER'],
    ['created_at', 'TEXT'],
  ]);
  ensureColumns(db, 'projects', [
    ['description', 'TEXT'],
    ['color', 'TEXT'],
    ['created_by_id', 'INTEGER'],
    ['created_at', 'TEXT'],
    ['updated_at', 'TEXT'],
    ['is_active', 'INTEGER'],
  ]);
  ensureColumns(db, 'tasks', [
    ['column_id', 'INTEGER'],
    ['team_id', 'INTEGER'],
    ['jira_name', 'TEXT'],
    ['target_version', 'TEXT'],
    ['description', 'TEXT'],
    ['assignee_id', 'INTEGER'],
    ['creator_id', 'INTEGER'],
    ['due_date', 'TEXT'],
    ['order_index', 'INTEGER'],
    ['is_deleted', 'INTEGER'],
    ['created_at', 'TEXT'],
    ['updated_at', 'TEXT'],
    ['data', 'TEXT'],
  ]);
}

function readExtras(db, tables) {
  const extras = {};
  if (!tables.has('kv_store')) return extras;
  try {
    const rows = db.prepare('SELECT key, value FROM kv_store').all();
    for (const r of rows) {
      try {
        extras[r.key] = JSON.parse(r.value);
      } catch (e) {
        extras[r.key] = r.value;
      }
    }
  } catch (e) {}
  return extras;
}

/**
 * Non-destructive UPSERT that:
 * 1. Uses UPDATE when the row already exists (preserving any unknown legacy columns like password_hash, tokens, etc., and avoiding ON DELETE CASCADE).
 * 2. Uses INSERT when the row is new, automatically supplying safe fallback values for any unknown legacy NOT NULL columns without defaults.
 */
function upsertRowPreservingColumns(db, tableName, pkCol, pkVal, columnValues) {
  const colInfoMap = getTableColumnInfo(db, tableName);
  if (colInfoMap.size === 0) return;

  const exists =
    pkCol && pkVal !== undefined && pkVal !== null
      ? Boolean(db.prepare(`SELECT 1 FROM ${tableName} WHERE ${pkCol} = ? LIMIT 1`).get(pkVal))
      : false;

  if (exists) {
    const setCols = [];
    const vals = [];
    for (const [col, val] of Object.entries(columnValues)) {
      if (col === pkCol) continue;
      if (colInfoMap.has(col) && val !== undefined) {
        setCols.push(`${col} = ?`);
        vals.push(val);
      }
    }
    if (setCols.length === 0) return;
    vals.push(pkVal);
    db.prepare(`UPDATE ${tableName} SET ${setCols.join(', ')} WHERE ${pkCol} = ?`).run(...vals);
  } else {
    const cols = [];
    const vals = [];
    const provided = new Set();

    if (pkCol && pkVal !== undefined && pkVal !== null && colInfoMap.has(pkCol)) {
      cols.push(pkCol);
      vals.push(pkVal);
      provided.add(pkCol);
    }

    for (const [col, val] of Object.entries(columnValues)) {
      if (provided.has(col)) continue;
      if (colInfoMap.has(col) && val !== undefined) {
        cols.push(col);
        vals.push(val);
        provided.add(col);
      }
    }

    // Fill safe defaults for any unknown legacy NOT NULL columns lacking a DEFAULT
    for (const [colName, info] of colInfoMap.entries()) {
      if (provided.has(colName)) continue;
      if (info.pk > 0) continue;
      if (info.notnull === 1 && (info.dflt_value === null || info.dflt_value === undefined)) {
        const upperType = String(info.type || '').toUpperCase();
        cols.push(colName);
        if (
          upperType.includes('INT') ||
          upperType.includes('REAL') ||
          upperType.includes('NUM') ||
          upperType.includes('BOOL') ||
          upperType.includes('FLOAT')
        ) {
          vals.push(0);
        } else if (upperType.includes('DATETIME') || upperType.includes('TIMESTAMP')) {
          vals.push(toSqliteDateTime(null));
        } else if (upperType.includes('DATE')) {
          vals.push(new Date().toISOString().slice(0, 10));
        } else {
          vals.push('');
        }
      }
    }

    if (cols.length === 0) return;
    const placeholders = cols.map(() => '?').join(', ');
    db.prepare(`INSERT INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders})`).run(...vals);
  }
}

function allocateCollisionSafeId(db, tableName, requestedId, isNewlyCreated) {
  const existing = db.prepare(`SELECT 1 FROM ${tableName} WHERE id = ? LIMIT 1`).get(requestedId);
  if (!existing || !isNewlyCreated) {
    return requestedId;
  }
  const row = db.prepare(`SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM ${tableName}`).get();
  return row ? Number(row.nextId) : requestedId + 1;
}

/**
 * Allocates a 32-bit-safe sequential integer ID for new comments/history rows
 * when the client passes a temporary 13-digit Date.now() timestamp ID.
 */
function resolveChildRowId(db, tableName, rawId) {
  const numId = typeof rawId === 'number' && !Number.isNaN(rawId) ? rawId : null;
  if (numId !== null) {
    const exists = db.prepare(`SELECT 1 FROM ${tableName} WHERE id = ? LIMIT 1`).get(numId);
    if (exists) return { id: numId, exists: true };
  }
  // Prefer sequential IDs < 2,000,000,000 so 32-bit legacy ORMs/APIs never overflow
  const smallMaxRow = db
    .prepare(`SELECT COALESCE(MAX(CASE WHEN id < 2000000000 THEN id ELSE 0 END), 0) AS maxSmall FROM ${tableName}`)
    .get();
  let candidate = Number(smallMaxRow?.maxSmall || 0) + 1;
  while (db.prepare(`SELECT 1 FROM ${tableName} WHERE id = ? LIMIT 1`).get(candidate)) {
    candidate++;
  }
  return { id: candidate, exists: false };
}

/**
 * Computes a deterministic revision token combining kv_store.updatedAt and a SHA-1 digest
 * of actual relational table contents, so edits made directly by legacy clients (which never
 * touch kv_store.updatedAt) are detected immediately on the next poll without causing false refreshes.
 */
function computeSnapshotRevision(kvUpdatedAt, stateSummary) {
  const hash = crypto.createHash('sha1').update(JSON.stringify(stateSummary)).digest('hex').slice(0, 12);
  return `${kvUpdatedAt || 'legacy'}#${hash}`;
}

/**
 * Pure read-only snapshot reader: never executes CREATE TABLE / ALTER TABLE / PRAGMA writes,
 * and reconciles live relational columns ahead of kv_store whenever legacy clients modify rows.
 */
function readSnapshot(db) {
  const tables = getExistingTables(db);
  if (tables.size === 0) return null;

  const extras = readExtras(db, tables);

  const userExtras = extras.ext_users || {};
  const teamExtras = extras.ext_teams || {};
  const projExtras = extras.ext_projects || {};
  const taskExtras = extras.ext_tasks || {};
  const verExtras = extras.ext_versions || {};

  // 1. Users
  const rawUsers = tables.has('users') ? db.prepare('SELECT * FROM users ORDER BY id ASC').all() : [];
  if (rawUsers.length === 0 && Array.isArray(extras.users) && extras.users.length > 0) {
    return extras;
  }
  const hasTasksTable = tables.has('tasks');
  const taskCount = hasTasksTable ? Number(db.prepare('SELECT count(*) as c FROM tasks').get()?.c || 0) : 0;
  if (rawUsers.length === 0 && taskCount === 0 && !tables.has('projects') && !tables.has('teams')) {
    return null;
  }

  const users = rawUsers.map((u) => {
    const ext = userExtras[u.id] || {};
    const role = normalizeRoleToFrontend(u.role);
    const compUser = u.computer_username || ext.computer_username || u.username || `user_${u.id}`;
    const displayName = u.display_name || u.username || `משתמש ${u.id}`;
    return {
      id: u.id,
      username: u.username || `user_${u.id}`,
      display_name: displayName,
      name: displayName,
      computer_username: compUser,
      computerUsername: compUser,
      computer_name: compUser,
      computerName: compUser,
      role,
      roleLabel: ROLE_LABELS[role] || ext.roleLabel || 'חבר צוות',
      email: u.email || ext.email || `${u.username || 'user'}@company.io`,
      created_at: u.created_at || ext.created_at || '2026-08-17',
      is_active: u.is_active !== 0,
      isActive: u.is_active !== 0,
      version: ext.version || 1,
    };
  });

  // Optional legacy team_members table support if present
  const dbTeamMembers = {};
  if (tables.has('team_members')) {
    try {
      for (const tm of db.prepare('SELECT * FROM team_members').all()) {
        if (tm.team_id !== undefined && tm.user_id !== undefined) {
          if (!dbTeamMembers[tm.team_id]) dbTeamMembers[tm.team_id] = [];
          if (!dbTeamMembers[tm.team_id].includes(tm.user_id)) {
            dbTeamMembers[tm.team_id].push(tm.user_id);
          }
        }
      }
    } catch (e) {}
  }

  // 2. Projects (filter out soft-deactivated projects where is_active === 0)
  const projCols = tables.has('projects') ? getTableColumns(db, 'projects') : new Set();
  const rawProjectsAll = tables.has('projects')
    ? db.prepare('SELECT * FROM projects ORDER BY id ASC').all()
    : [];
  const rawProjects = projCols.has('is_active')
    ? rawProjectsAll.filter((p) => p.is_active !== 0)
    : rawProjectsAll;

  const kvProjsById = {};
  if (Array.isArray(extras.projects)) {
    for (const kp of extras.projects) {
      if (kp && kp.id !== undefined) kvProjsById[kp.id] = kp;
    }
  }
  const projects = rawProjects.map((p) => {
    const ext = projExtras[p.id] || {};
    const kvP = kvProjsById[p.id] || {};
    return {
      id: p.id,
      team_id: p.team_id || 1,
      teamId: p.team_id || 1,
      name: p.name,
      key: p.key || `PRJ-${p.id}`,
      description: p.description ?? ext.description ?? kvP.description ?? '',
      color: p.color || ext.color || kvP.color || '#3B82F6',
      created_by: p.created_by_id || 1,
      created_at: p.created_at || kvP.created_at || '2026-08-17',
      updated_at: p.updated_at || kvP.updated_at || '2026-08-17',
      is_archived: p.is_active === 0 ? 1 : 0,
      sort_order: ext.sort_order ?? p.id,
      version: ext.version ?? 1,
      attachments: ext.attachments || [],
    };
  });

  // 3. Assignments, Comments, History (loaded before Teams & Tasks so team membership fallback can inspect them)
  const assignmentsByTask = {};
  if (tables.has('task_assignments')) {
    for (const a of db.prepare('SELECT * FROM task_assignments').all()) {
      if (!assignmentsByTask[a.task_id]) assignmentsByTask[a.task_id] = [];
      if (!assignmentsByTask[a.task_id].includes(a.user_id)) {
        assignmentsByTask[a.task_id].push(a.user_id);
      }
    }
  }

  const commentsByTask = {};
  const hasCommentsTable = tables.has('comments');
  if (hasCommentsTable) {
    for (const c of db.prepare('SELECT * FROM comments ORDER BY id ASC').all()) {
      if (!commentsByTask[c.task_id]) commentsByTask[c.task_id] = [];
      commentsByTask[c.task_id].push({
        id: c.id,
        task_id: c.task_id,
        user_id: c.user_id,
        userId: c.user_id,
        text: c.content,
        created_at: c.created_at,
        at: c.created_at,
        updated_at: c.created_at,
        is_edited: false,
        version: 1,
      });
    }
  }

  const historyByTask = {};
  const hasHistoryTable = tables.has('task_history');
  if (hasHistoryTable) {
    for (const h of db.prepare('SELECT * FROM task_history ORDER BY id ASC').all()) {
      if (!historyByTask[h.task_id]) historyByTask[h.task_id] = [];
      historyByTask[h.task_id].push({
        id: h.id,
        task_id: h.task_id,
        user_id: h.user_id,
        user_display_name: h.user_display_name,
        action: h.action,
        old_value: h.old_value,
        new_value: h.new_value,
        text: h.new_value || `${h.user_display_name || 'משתמש'} ביצע ${h.action}`,
        created_at: h.created_at,
      });
    }
  }

  // 4. Tasks (filter out soft-deleted tasks where is_deleted = 1 so deletions sync both ways)
  const taskCols = hasTasksTable ? getTableColumns(db, 'tasks') : new Set();
  const rawTasksAll = hasTasksTable ? db.prepare('SELECT * FROM tasks ORDER BY id ASC').all() : [];
  const rawTasks = taskCols.has('is_deleted')
    ? rawTasksAll.filter((t) => !t.is_deleted)
    : rawTasksAll;

  // Synthesize a fallback project if tasks exist without any projects row
  if (projects.length === 0 && rawTasks.length > 0) {
    projects.push({
      id: 1,
      team_id: 1,
      teamId: 1,
      name: 'פרויקט ראשי',
      key: 'MAIN',
      description: '',
      color: '#3B82F6',
      created_by: 1,
      created_at: '2026-08-17',
      updated_at: '2026-08-17',
      is_archived: 0,
      sort_order: 1,
      version: 1,
      attachments: [],
    });
  }

  // 5. Teams
  const rawTeams = tables.has('teams') ? db.prepare('SELECT * FROM teams ORDER BY id ASC').all() : [];
  const kvTeamsById = {};
  if (Array.isArray(extras.teams)) {
    for (const kt of extras.teams) {
      if (kt && kt.id !== undefined) kvTeamsById[kt.id] = kt;
    }
  }
  const activeProjectIds = new Set(projects.map((p) => p.id));
  const teams = rawTeams.map((t) => {
    const ext = teamExtras[t.id] || {};
    const kvT = kvTeamsById[t.id] || {};
    const leadChangedExternally =
      ext._synced_created_by_id !== undefined &&
      t.created_by_id !== null &&
      t.created_by_id !== undefined &&
      t.created_by_id !== ext._synced_created_by_id;
    const leadUserId = leadChangedExternally
      ? t.created_by_id
      : (ext.lead_user_id ?? t.created_by_id ?? kvT.lead_user_id ?? 1);

    let memberIds;
    if (Array.isArray(dbTeamMembers[t.id]) && dbTeamMembers[t.id].length > 0) {
      memberIds = dbTeamMembers[t.id];
    } else if (Array.isArray(ext.member_user_ids)) {
      memberIds = ext.member_user_ids;
    } else if (Array.isArray(kvT.member_user_ids)) {
      memberIds = kvT.member_user_ids;
    } else {
      // Derive team members from users active on this team's projects on virgin legacy DBs
      const derived = new Set([leadUserId]);
      const teamProjIds = new Set(projects.filter((p) => p.team_id === t.id).map((p) => p.id));
      for (const tk of rawTasks) {
        if (tk.team_id === t.id || teamProjIds.has(tk.project_id)) {
          if (tk.assignee_id) derived.add(tk.assignee_id);
          if (tk.creator_id) derived.add(tk.creator_id);
          for (const uid of assignmentsByTask[tk.id] || []) derived.add(uid);
        }
      }
      memberIds = Array.from(derived).filter(Boolean);
    }

    return {
      id: t.id,
      name: t.name,
      description: t.description ?? ext.description ?? kvT.description ?? '',
      color: t.color || ext.color || kvT.color || '#3B82F6',
      lead_user_id: leadUserId,
      member_user_ids: memberIds,
      created_at: t.created_at || kvT.created_at || '2026-08-17',
    };
  });

  if (teams.length === 0 && projects.length > 0) {
    teams.push({
      id: 1,
      name: 'צוות ראשי',
      description: '',
      color: '#3B82F6',
      lead_user_id: users[0]?.id || 1,
      member_user_ids: users.map((u) => u.id),
      created_at: '2026-08-17',
    });
  }

  // 6. Columns: keep saved custom columns for active projects AND auto-generate canonical 6 columns
  // for any project lacking columns (e.g., projects newly created in the legacy website!)
  const savedColumns = Array.isArray(extras.ext_columns)
    ? extras.ext_columns.filter((c) => activeProjectIds.has(c.project_id || c.projectId))
    : [];
  const columns = [...savedColumns];
  for (const p of projects) {
    const hasColsForProj = columns.some((c) => (c.project_id || c.projectId) === p.id);
    if (!hasColsForProj) {
      for (const c of CANONICAL_COLS) {
        columns.push({
          id: p.id * 100 + c.suffix,
          project_id: p.id,
          projectId: p.id,
          name: c.name,
          color: c.color,
          sort_order: c.sort_order,
          version: 1,
        });
      }
    }
  }

  // 7. Versions (read from system_versions, fallback to versions table if present)
  let rawVersions = [];
  if (tables.has('system_versions')) {
    rawVersions = db.prepare('SELECT * FROM system_versions ORDER BY id ASC').all();
  } else if (tables.has('versions')) {
    rawVersions = db.prepare('SELECT * FROM versions ORDER BY id ASC').all();
  }
  const versions = rawVersions.map((v) => {
    const ext = verExtras[v.id] || {};
    return {
      id: v.id,
      project_id: ext.project_id ?? null,
      projectId: ext.project_id ?? null,
      name: v.name,
      release_date: v.release_date ? String(v.release_date).split(' ')[0].split('T')[0] : null,
      releaseDate: v.release_date ? String(v.release_date).split(' ')[0].split('T')[0] : null,
      description: v.description || '',
      status: ext.status || v.status || 'planned',
      created_at: v.created_at || '2026-08-17',
    };
  });

  // 8. Map Tasks with Two-Way Legacy Reconciliation
  const kvTasksById = {};
  if (Array.isArray(extras.tasks)) {
    for (const kt of extras.tasks) {
      if (kt && kt.id !== undefined) kvTasksById[kt.id] = kt;
    }
  }

  const tasks = rawTasks.map((t) => {
    const ext = taskExtras[t.id] || {};
    const synced = ext._synced || null;
    let parsedData = null;
    if (typeof t.data === 'string' && t.data.trim()) {
      try {
        parsedData = JSON.parse(t.data);
      } catch (e) {}
    }
    const hasSavedExt = Object.prototype.hasOwnProperty.call(taskExtras, String(t.id));
    const kvTask = !parsedData && !hasSavedExt ? kvTasksById[t.id] || {} : {};

    const pId = t.project_id || 1;
    const project = projects.find((p) => p.id === pId) || projects[0];
    const tId = t.team_id || (project ? project.team_id : 1);
    const colSuffix = mapStatusToColSuffix(t.status);
    const canonicalColId = pId * 100 + colSuffix;
    const canonicalStatusName = mapStatusToFrontend(t.status);

    // Detect if status was modified in the legacy app since new app's last write
    const savedColOrExtStatus = ext.status || parsedData?.status;
    const statusChangedExternally = synced
      ? Boolean(t.status && String(t.status).toLowerCase() !== String(synced.db_status || '').toLowerCase())
      : Boolean(
          t.status &&
            savedColOrExtStatus &&
            mapStatusToColSuffix(t.status) !== mapStatusToColSuffix(savedColOrExtStatus)
        );

    let colId;
    let statusName;
    if (statusChangedExternally || (!hasSavedExt && !parsedData)) {
      const matchingProjCol =
        columns.find((c) => (c.project_id || c.projectId) === pId && c.id === canonicalColId) ||
        columns.find((c) => (c.project_id || c.projectId) === pId && mapStatusToColSuffix(c.name) === colSuffix);
      colId = matchingProjCol ? matchingProjCol.id : canonicalColId;
      statusName = matchingProjCol ? matchingProjCol.name : canonicalStatusName;
    } else {
      colId = ext.column_id || t.column_id || parsedData?.column_id || canonicalColId;
      statusName = ext.status || parsedData?.status || canonicalStatusName;
    }

    // Detect if assignees were modified in legacy task_assignments or tasks.assignee_id
    const hasAssignmentsTable = tables.has('task_assignments');
    const assigned = assignmentsByTask[t.id] || [];
    const assignmentsChangedExternally =
      hasAssignmentsTable &&
      synced &&
      Array.isArray(synced.assignees) &&
      JSON.stringify(assigned) !== JSON.stringify(synced.assignees);
    const directAssigneeChangedExternally =
      !hasAssignmentsTable &&
      taskCols.has('assignee_id') &&
      synced &&
      Object.prototype.hasOwnProperty.call(synced, 'assignee_id') &&
      (t.assignee_id ?? null) !== (synced.assignee_id ?? null);

    let assigneeId;
    let minionIds;
    if (assignmentsChangedExternally) {
      assigneeId = assigned.length > 0 ? assigned[0] : null;
      minionIds = assigned.length > 1 ? assigned.slice(1) : [];
    } else if (directAssigneeChangedExternally) {
      assigneeId = t.assignee_id ?? null;
      minionIds = Array.isArray(ext.minion_ids) ? ext.minion_ids : [];
    } else if (hasSavedExt && Object.prototype.hasOwnProperty.call(ext, 'assignee_id')) {
      assigneeId = ext.assignee_id;
      minionIds = Array.isArray(ext.minion_ids) ? ext.minion_ids : assigned.slice(1);
    } else if (assigned.length > 0) {
      assigneeId = assigned[0];
      minionIds = assigned.slice(1);
    } else if (parsedData && Object.prototype.hasOwnProperty.call(parsedData, 'assignee_id')) {
      assigneeId = parsedData.assignee_id;
      minionIds = Array.isArray(parsedData.minion_ids) ? parsedData.minion_ids : [];
    } else {
      assigneeId = t.assignee_id ?? t.creator_id ?? null;
      minionIds = kvTask.minion_ids || [];
    }

    // Always prefer live relational tasks.due_date when column exists so legacy edits are never shadowed
    const rawDue = taskCols.has('due_date')
      ? t.due_date
      : Object.prototype.hasOwnProperty.call(ext, 'due_date')
      ? ext.due_date
      : parsedData?.due_date ?? kvTask.due_date ?? null;
    const dueDate = rawDue ? String(rawDue).split(' ')[0].split('T')[0] : null;

    const isDone = mapStatusToColSuffix(statusName) === 4 || mapStatusToColSuffix(t.status) === 4;
    const preservedCreatedAt = t.created_at || ext.created_at || parsedData?.created_at || kvTask.created_at || null;
    const preservedUpdatedAt = t.updated_at || parsedData?.updated_at || kvTask.updated_at || preservedCreatedAt || null;
    const rawStart = Object.prototype.hasOwnProperty.call(ext, 'start_date')
      ? ext.start_date
      : parsedData?.start_date ??
        kvTask.start_date ??
        (preservedCreatedAt ? String(preservedCreatedAt).split(' ')[0].split('T')[0] : null);

    let completedAt;
    if (statusChangedExternally) {
      completedAt =
        isDone && preservedUpdatedAt
          ? String(preservedUpdatedAt).split(' ')[0].split('T')[0]
          : isDone
          ? new Date().toISOString().slice(0, 10)
          : null;
    } else if (Object.prototype.hasOwnProperty.call(ext, 'completed_at')) {
      completedAt = isDone ? ext.completed_at || (preservedUpdatedAt ? String(preservedUpdatedAt).split(' ')[0].split('T')[0] : null) : null;
    } else if (parsedData && Object.prototype.hasOwnProperty.call(parsedData, 'completed_at')) {
      completedAt = isDone ? parsedData.completed_at : null;
    } else {
      completedAt = isDone && preservedUpdatedAt ? String(preservedUpdatedAt).split(' ')[0].split('T')[0] : null;
    }

    // Comments: ALWAYS treat the relational `comments` table as authoritative when it exists,
    // enriching with comment_extras (images, edit metadata) so legacy comments are never hidden or wiped!
    const commentExtraMap = ext.comment_extras || {};
    const parsedCommentMap = {};
    if (Array.isArray(parsedData?.comments)) {
      for (const pc of parsedData.comments) {
        if (pc && pc.id !== undefined) parsedCommentMap[pc.id] = pc;
      }
    }
    const baseComments = hasCommentsTable
      ? commentsByTask[t.id] || []
      : Array.isArray(parsedData?.comments)
      ? parsedData.comments
      : kvTask.comments || [];

    const mergedComments = baseComments.map((c) => {
      const ce = commentExtraMap[c.id] || parsedCommentMap[c.id] || {};
      return {
        ...c,
        image_url: c.image_url ?? ce.image_url,
        image_name: c.image_name ?? ce.image_name,
        is_edited: c.is_edited || ce.is_edited || false,
        updated_at: ce.updated_at || c.updated_at || c.created_at,
      };
    });

    // History: ALWAYS treat relational `task_history` table as authoritative when it exists
    const resolvedHistory = hasHistoryTable
      ? historyByTask[t.id] || []
      : Array.isArray(parsedData?.history)
      ? parsedData.history
      : kvTask.history || [];

    return {
      id: t.id,
      project_id: pId,
      projectId: pId,
      column_id: colId,
      columnId: colId,
      team_id: tId,
      teamId: tId,
      jira_key: t.jira_name || ext.jira_key || parsedData?.jira_key || kvTask.jira_key || `TASK-${t.id}`,
      jiraKey: t.jira_name || ext.jira_key || parsedData?.jira_key || kvTask.jira_key || `TASK-${t.id}`,
      target_version: t.target_version ?? parsedData?.target_version ?? kvTask.target_version ?? '',
      targetVersion: t.target_version ?? parsedData?.target_version ?? kvTask.target_version ?? '',
      title: t.title,
      description: t.description ?? parsedData?.description ?? '',
      priority: mapPriorityToFrontend(t.priority),
      status: statusName,
      assignee_id: assigneeId,
      assigneeId: assigneeId,
      minion_ids: minionIds,
      minionIds: minionIds,
      start_date: rawStart,
      startDate: rawStart,
      due_date: dueDate,
      dueDate: dueDate,
      completed_at: completedAt,
      completedAt: completedAt,
      created_by: t.creator_id || parsedData?.created_by || 1,
      sort_order:
        t.order_index !== null && t.order_index !== undefined
          ? t.order_index
          : parsedData?.sort_order ?? t.id,
      is_archived: 0,
      version: ext.version || parsedData?.version || 1,
      created_at: preservedCreatedAt,
      updated_at: preservedUpdatedAt,
      tag_ids: ext.tag_ids || parsedData?.tag_ids || kvTask.tag_ids || [],
      tagIds: ext.tag_ids || parsedData?.tag_ids || kvTask.tag_ids || [],
      attachments: ext.attachments || parsedData?.attachments || kvTask.attachments || [],
      subtasks: ext.subtasks || parsedData?.subtasks || kvTask.subtasks || [],
      comments: mergedComments,
      history: resolvedHistory,
    };
  });

  // Also ensure any target_version string added by a legacy user appears in versions list
  const existingVersionNames = new Set(versions.map((v) => (v.name || '').trim().toLowerCase()));
  let nextDerivedVerId = versions.reduce((m, v) => Math.max(m, Number(v.id) || 0), 0) + 1;
  for (const tk of tasks) {
    const tv = (tk.target_version || '').trim();
    if (tv && !existingVersionNames.has(tv.toLowerCase())) {
      existingVersionNames.add(tv.toLowerCase());
      versions.push({
        id: nextDerivedVerId++,
        project_id: null,
        projectId: null,
        name: tv,
        release_date: null,
        releaseDate: null,
        description: '',
        status: 'in_progress',
        created_at: '2026-08-17',
      });
    }
  }

  const resolvedTags = Array.isArray(extras.ext_tags) ? extras.ext_tags : DEFAULT_TAGS;

  const updatedAt = computeSnapshotRevision(extras.updatedAt, {
    u: users.map((u) => [u.id, u.username, u.display_name, u.role, u.computer_username, u.email, u.is_active]),
    tm: teams.map((t) => [t.id, t.name, t.description, t.color, t.lead_user_id, t.member_user_ids]),
    p: projects.map((p) => [p.id, p.team_id, p.name, p.key, p.description, p.color, p.attachments?.length || 0]),
    c: columns.map((c) => [c.id, c.project_id, c.name, c.color, c.sort_order]),
    v: versions.map((v) => [v.id, v.name, v.release_date, v.description, v.status]),
    tk: tasks.map((t) => [
      t.id,
      t.project_id,
      t.column_id,
      t.team_id,
      t.jira_key,
      t.target_version,
      t.title,
      t.description,
      t.priority,
      t.status,
      t.assignee_id,
      t.minion_ids,
      t.start_date,
      t.due_date,
      t.completed_at,
      t.sort_order,
      t.tag_ids,
      t.subtasks,
      t.attachments?.length || 0,
      t.comments?.map((cm) => [cm.id, cm.text, cm.is_edited, Boolean(cm.image_url)]),
      t.history?.length || 0,
    ]),
  });

  return {
    users,
    teams,
    projects,
    columns,
    tasks,
    versions,
    tags: resolvedTags,
    updatedAt,
  };
}

/**
 * Coexistence-safe writer:
 * - Never executes bulk `DELETE FROM <table>` unless `syncMeta?.isFullReset === true`.
 * - Preserves unknown legacy columns via `UPDATE` on existing rows.
 * - Resolves ID collisions when both legacy and new clients create items concurrently.
 * - Performs field-level task updates when `syncMeta` is supplied so concurrent edits on different tasks (or even different fields of the same task) do not clobber each other.
 */
function saveSnapshot(db, payload, syncMeta = null, dbFilePath = null) {
  initTables(db, dbFilePath);

  const nowIso = new Date().toISOString();
  const nowSql = formatDateToSqlite(new Date(nowIso));
  const conventions = detectDbConventions(db);
  const tables = getExistingTables(db);
  const currentExtras = readExtras(db, tables);
  const kvStmt = db.prepare('INSERT OR REPLACE INTO kv_store (key, value, updated_at) VALUES (?, ?, ?)');

  const isFullReset = Boolean(syncMeta?.isFullReset);
  const hasDiffMeta = Boolean(syncMeta && !isFullReset);

  const createdSets = {
    users: new Set(syncMeta?.created?.users || []),
    teams: new Set(syncMeta?.created?.teams || []),
    projects: new Set(syncMeta?.created?.projects || []),
    columns: new Set(syncMeta?.created?.columns || []),
    versions: new Set(syncMeta?.created?.versions || []),
    tasks: new Set(syncMeta?.created?.tasks || []),
  };
  const updatedSets = {
    users: new Set(syncMeta?.updated?.users || []),
    teams: new Set(syncMeta?.updated?.teams || []),
    projects: new Set(syncMeta?.updated?.projects || []),
    columns: new Set(syncMeta?.updated?.columns || []),
    versions: new Set(syncMeta?.updated?.versions || []),
    tasks: new Set(syncMeta?.updated?.tasks || []),
  };
  const deletedSets = {
    users: new Set(syncMeta?.deleted?.users || []),
    teams: new Set(syncMeta?.deleted?.teams || []),
    projects: new Set(syncMeta?.deleted?.projects || []),
    columns: new Set(syncMeta?.deleted?.columns || []),
    versions: new Set(syncMeta?.deleted?.versions || []),
    tasks: new Set(syncMeta?.deleted?.tasks || []),
  };
  const taskPatches = syncMeta?.taskPatches || {};

  const projectColInfo = getTableColumnInfo(db, 'projects');
  const taskColInfo = getTableColumnInfo(db, 'tasks');
  const versionColInfo = getTableColumnInfo(db, 'system_versions');

  // Track remapped IDs if a newly created entity collided with an ID taken concurrently in SQLite
  const projectIdRemap = new Map();

  db.exec('BEGIN IMMEDIATE TRANSACTION;');
  try {
    if (isFullReset) {
      db.exec('DELETE FROM task_assignments;');
      db.exec('DELETE FROM comments;');
      db.exec('DELETE FROM task_history;');
      db.exec('DELETE FROM tasks;');
      db.exec('DELETE FROM system_versions;');
      db.exec('DELETE FROM projects;');
      db.exec('DELETE FROM teams;');
      db.exec('DELETE FROM users;');
    }

    // 1. USERS
    if (Array.isArray(payload.users)) {
      const userExtras = isFullReset ? {} : { ...(currentExtras.ext_users || {}) };
      for (const idToDel of deletedSets.users) {
        db.prepare('DELETE FROM users WHERE id = ?').run(idToDel);
        delete userExtras[idToDel];
      }
      for (const u of payload.users) {
        const isNew = createdSets.users.has(u.id);
        const shouldWrite = !hasDiffMeta || isNew || updatedSets.users.has(u.id);
        if (!shouldWrite) continue;

        const targetId = allocateCollisionSafeId(db, 'users', u.id, isNew);
        const compUser = u.computer_username || u.computerUsername || u.computer_name || u.username || '';
        const createdSql = toSqliteDateTime(u.created_at, nowSql);

        upsertRowPreservingColumns(db, 'users', 'id', targetId, {
          username: u.username || compUser || `user_${targetId}`,
          display_name: u.name || u.display_name || '',
          role: normalizeRoleToDb(u.role, conventions),
          computer_username: compUser,
          email: u.email || `${u.username || 'user'}@company.io`,
          created_at: createdSql,
          is_active: u.is_active !== false ? 1 : 0,
          updated_at: nowSql,
        });

        userExtras[targetId] = {
          computer_username: compUser,
          email: u.email || `${u.username || 'user'}@company.io`,
          roleLabel: ROLE_LABELS[normalizeRoleToFrontend(u.role)] || u.roleLabel,
          created_at: createdSql,
          version: u.version || 1,
        };
      }
      kvStmt.run('ext_users', JSON.stringify(userExtras), nowIso);
      db.exec("DELETE FROM kv_store WHERE key = 'users';");
    }

    // 2. TEAMS
    if (Array.isArray(payload.teams)) {
      const teamExtras = isFullReset ? {} : { ...(currentExtras.ext_teams || {}) };
      for (const idToDel of deletedSets.teams) {
        db.prepare('DELETE FROM teams WHERE id = ?').run(idToDel);
        delete teamExtras[idToDel];
      }
      for (const t of payload.teams) {
        const isNew = createdSets.teams.has(t.id);
        const shouldWrite = !hasDiffMeta || isNew || updatedSets.teams.has(t.id);
        if (!shouldWrite) continue;

        const targetId = allocateCollisionSafeId(db, 'teams', t.id, isNew);
        const createdSql = toSqliteDateTime(t.created_at, nowSql);
        const leadId = t.lead_user_id || 1;

        upsertRowPreservingColumns(db, 'teams', 'id', targetId, {
          name: t.name || '',
          description: t.description || '',
          color: t.color || '#3B82F6',
          created_by_id: leadId,
          created_at: createdSql,
          updated_at: nowSql,
        });

        teamExtras[targetId] = {
          description: t.description || '',
          color: t.color || '#3B82F6',
          lead_user_id: t.lead_user_id,
          _synced_created_by_id: leadId,
          member_user_ids: t.member_user_ids || [],
        };
      }
      kvStmt.run('ext_teams', JSON.stringify(teamExtras), nowIso);
      db.exec("DELETE FROM kv_store WHERE key = 'teams';");
    }

    // 3. PROJECTS
    if (Array.isArray(payload.projects)) {
      const projExtras = isFullReset ? {} : { ...(currentExtras.ext_projects || {}) };
      for (const idToDel of deletedSets.projects) {
        if (projectColInfo.has('is_active')) {
          db.prepare('UPDATE projects SET is_active = 0, updated_at = ? WHERE id = ?').run(nowSql, idToDel);
        } else {
          db.prepare('DELETE FROM projects WHERE id = ?').run(idToDel);
        }
        delete projExtras[idToDel];
      }
      for (const p of payload.projects) {
        const isNew = createdSets.projects.has(p.id);
        const shouldWrite = !hasDiffMeta || isNew || updatedSets.projects.has(p.id);
        if (!shouldWrite) continue;

        const targetId = allocateCollisionSafeId(db, 'projects', p.id, isNew);
        if (targetId !== p.id) {
          projectIdRemap.set(p.id, targetId);
        }
        const createdSql = toSqliteDateTime(p.created_at, nowSql);

        upsertRowPreservingColumns(db, 'projects', 'id', targetId, {
          team_id: p.team_id || p.teamId || 1,
          name: p.name || '',
          key: p.key || `PRJ-${targetId}`,
          description: p.description || '',
          color: p.color || '#3B82F6',
          created_by_id: p.created_by || 1,
          created_at: createdSql,
          updated_at: nowSql,
          is_active: p.is_archived ? 0 : 1,
        });

        projExtras[targetId] = {
          description: p.description || '',
          color: p.color || '#3B82F6',
          is_archived: p.is_archived ? 1 : 0,
          sort_order: p.sort_order,
          version: p.version || 1,
          attachments: p.attachments || [],
        };
      }
      kvStmt.run('ext_projects', JSON.stringify(projExtras), nowIso);
      db.exec("DELETE FROM kv_store WHERE key = 'projects';");
    }

    // 4. COLUMNS
    if (Array.isArray(payload.columns)) {
      let nextCols;
      if (hasDiffMeta && Array.isArray(currentExtras.ext_columns)) {
        const byId = new Map(currentExtras.ext_columns.map((c) => [c.id, c]));
        for (const delId of deletedSets.columns) {
          byId.delete(delId);
        }
        for (const delProjId of deletedSets.projects) {
          for (const [cid, col] of byId.entries()) {
            if ((col.project_id || col.projectId) === delProjId) byId.delete(cid);
          }
        }
        for (const c of payload.columns) {
          if (createdSets.columns.has(c.id) || updatedSets.columns.has(c.id) || !byId.has(c.id)) {
            const origProjId = c.project_id || c.projectId;
            const mappedProjId = projectIdRemap.get(origProjId) || origProjId;
            const mappedColId =
              mappedProjId !== origProjId && c.id >= origProjId * 100 && c.id <= origProjId * 100 + 99
                ? mappedProjId * 100 + (c.id % 100)
                : c.id;
            byId.set(mappedColId, {
              ...c,
              id: mappedColId,
              project_id: mappedProjId,
              projectId: mappedProjId,
            });
          }
        }
        nextCols = Array.from(byId.values());
      } else {
        nextCols = payload.columns;
      }
      kvStmt.run('ext_columns', JSON.stringify(nextCols), nowIso);
      db.exec("DELETE FROM kv_store WHERE key = 'columns';");
    }

    // 5. VERSIONS (system_versions)
    if (Array.isArray(payload.versions)) {
      const verExtras = isFullReset ? {} : { ...(currentExtras.ext_versions || {}) };
      for (const idToDel of deletedSets.versions) {
        db.prepare('DELETE FROM system_versions WHERE id = ?').run(idToDel);
        delete verExtras[idToDel];
      }
      const relDateType = versionColInfo.get('release_date')?.type || 'TEXT';
      for (const v of payload.versions) {
        const isNew = createdSets.versions.has(v.id);
        const shouldWrite = !hasDiffMeta || isNew || updatedSets.versions.has(v.id);
        if (!shouldWrite) continue;

        const targetId = allocateCollisionSafeId(db, 'system_versions', v.id, isNew);
        const rawRel = v.release_date ?? v.releaseDate ?? null;

        upsertRowPreservingColumns(db, 'system_versions', 'id', targetId, {
          name: v.name || '',
          release_date: formatDateColumnValue(rawRel, relDateType),
          description: v.description || '',
          created_at: toSqliteDateTime(v.created_at, nowSql),
        });

        verExtras[targetId] = {
          project_id: v.project_id ?? v.projectId ?? null,
          status: v.status || 'planned',
        };
      }
      kvStmt.run('ext_versions', JSON.stringify(verExtras), nowIso);
      db.exec("DELETE FROM kv_store WHERE key = 'versions';");
    }

    // 6. TASKS + ASSIGNMENTS + COMMENTS + HISTORY
    if (Array.isArray(payload.tasks)) {
      const taskExtras = isFullReset ? {} : { ...(currentExtras.ext_tasks || {}) };
      const dueDateColType = taskColInfo.get('due_date')?.type || 'TEXT';

      // Explicit task deletions (soft-delete via is_deleted = 1 to match legacy Python behavior & preserve FKs)
      for (const idToDel of deletedSets.tasks) {
        if (taskColInfo.has('is_deleted')) {
          db.prepare('UPDATE tasks SET is_deleted = 1, updated_at = ? WHERE id = ?').run(nowSql, idToDel);
        } else {
          db.prepare('DELETE FROM task_assignments WHERE task_id = ?').run(idToDel);
          db.prepare('DELETE FROM comments WHERE task_id = ?').run(idToDel);
          db.prepare('DELETE FROM task_history WHERE task_id = ?').run(idToDel);
          db.prepare('DELETE FROM tasks WHERE id = ?').run(idToDel);
        }
        delete taskExtras[idToDel];
      }

      // Soft-delete tasks belonging to explicitly deleted projects
      for (const delProjId of deletedSets.projects) {
        if (taskColInfo.has('is_deleted')) {
          db.prepare('UPDATE tasks SET is_deleted = 1, updated_at = ? WHERE project_id = ?').run(nowSql, delProjId);
        }
      }

      for (const tk of payload.tasks) {
        const isNew = createdSets.tasks.has(tk.id);
        const isUpdated = updatedSets.tasks.has(tk.id);
        const shouldWrite = !hasDiffMeta || isNew || isUpdated;
        if (!shouldWrite) continue;

        const targetId = allocateCollisionSafeId(db, 'tasks', tk.id, isNew);
        const patchInfo = hasDiffMeta && !isNew ? taskPatches[tk.id] || null : null;
        const changedFields = patchInfo?.changedFields ? new Set(patchInfo.changedFields) : null;
        const fieldTouched = (fieldGroup) => !changedFields || changedFields.has(fieldGroup);

        const origProjId = tk.project_id || tk.projectId || 1;
        const pId = projectIdRemap.get(origProjId) || origProjId;
        const tId = tk.team_id || tk.teamId || 1;
        const assigneeId = tk.assignee_id !== undefined ? tk.assignee_id : tk.assigneeId ?? null;
        const minionIds = Array.isArray(tk.minion_ids || tk.minionIds) ? tk.minion_ids || tk.minionIds : [];
        const dbStatus = mapStatusToDb(tk.status, conventions);
        const dbPriority = mapPriorityToDb(tk.priority, conventions);
        const formattedDueDate = formatDateColumnValue(tk.due_date ?? tk.dueDate ?? null, dueDateColType);
        const createdSql = toSqliteDateTime(tk.created_at, nowSql);

        let jiraName = tk.jira_key || tk.jiraKey || `TASK-${targetId}`;
        if (isNew && targetId !== tk.id && jiraName.endsWith(`-${tk.id}`)) {
          jiraName = jiraName.slice(0, -String(tk.id).length) + String(targetId);
        }

        // Build column update map — when field-level diff is available on an existing task,
        // only overwrite relational columns the user actually changed so concurrent legacy edits survive!
        const rowValues = {};
        if (!changedFields || isNew) {
          Object.assign(rowValues, {
            project_id: pId,
            column_id: tk.column_id || tk.columnId || 1,
            team_id: tId,
            jira_name: jiraName,
            target_version: tk.target_version ?? tk.targetVersion ?? '',
            title: tk.title || '',
            description: tk.description ?? '',
            priority: dbPriority,
            status: dbStatus,
            assignee_id: assigneeId,
            creator_id: tk.created_by || 1,
            due_date: formattedDueDate,
            order_index: tk.sort_order ?? targetId,
            is_deleted: tk.is_archived ? 1 : 0,
            created_at: createdSql,
            updated_at: nowSql,
          });
        } else {
          if (fieldTouched('project_or_team')) {
            rowValues.project_id = pId;
            rowValues.team_id = tId;
          }
          if (fieldTouched('status_or_col')) {
            rowValues.column_id = tk.column_id || tk.columnId || 1;
            rowValues.status = dbStatus;
          }
          if (fieldTouched('jira_key')) rowValues.jira_name = jiraName;
          if (fieldTouched('target_version')) rowValues.target_version = tk.target_version ?? tk.targetVersion ?? '';
          if (fieldTouched('title')) rowValues.title = tk.title || '';
          if (fieldTouched('description')) rowValues.description = tk.description ?? '';
          if (fieldTouched('priority')) rowValues.priority = dbPriority;
          if (fieldTouched('assignees')) rowValues.assignee_id = assigneeId;
          if (fieldTouched('due_date')) rowValues.due_date = formattedDueDate;
          if (fieldTouched('sort_order')) rowValues.order_index = tk.sort_order ?? targetId;
          if (fieldTouched('is_archived')) rowValues.is_deleted = tk.is_archived ? 1 : 0;
          rowValues.updated_at = nowSql;
        }

        upsertRowPreservingColumns(db, 'tasks', 'id', targetId, rowValues);

        // Assignments: only rewrite for this task if new or assignees changed
        const allAssignees = [];
        if (assigneeId) allAssignees.push(assigneeId);
        for (const mId of minionIds) {
          if (mId && !allAssignees.includes(mId)) allAssignees.push(mId);
        }
        if (isNew || fieldTouched('assignees')) {
          db.prepare('DELETE FROM task_assignments WHERE task_id = ?').run(targetId);
          const insAssign = db.prepare('INSERT INTO task_assignments (task_id, user_id) VALUES (?, ?)');
          for (const uId of allAssignees) {
            insAssign.run(targetId, uId);
          }
        }

        // Comments: delete ONLY explicitly deleted comment IDs, and upsert new/edited comments
        // so comments added concurrently by legacy users are never deleted!
        const prevExt = taskExtras[targetId] || {};
        const commentExtras = isFullReset ? {} : { ...(prevExt.comment_extras || {}) };
        if (Array.isArray(patchInfo?.deletedCommentIds)) {
          for (const delCid of patchInfo.deletedCommentIds) {
            db.prepare('DELETE FROM comments WHERE id = ? AND task_id = ?').run(delCid, targetId);
            delete commentExtras[delCid];
          }
        }
        if ((isNew || fieldTouched('comments')) && Array.isArray(tk.comments)) {
          const dirtyCommentIds = patchInfo?.dirtyCommentIds ? new Set(patchInfo.dirtyCommentIds) : null;
          for (const c of tk.comments) {
            if (dirtyCommentIds && !dirtyCommentIds.has(c.id)) continue;
            const resolved = resolveChildRowId(db, 'comments', c.id);
            const cCreatedSql = toSqliteDateTime(c.created_at || c.at, nowSql);
            upsertRowPreservingColumns(db, 'comments', 'id', resolved.id, {
              task_id: targetId,
              user_id: c.user_id || c.userId || 1,
              content: c.text ?? c.content ?? '',
              created_at: cCreatedSql,
            });
            commentExtras[resolved.id] = {
              image_url: c.image_url,
              image_name: c.image_name,
              is_edited: Boolean(c.is_edited),
              updated_at: toSqliteDateTime(c.updated_at || c.created_at || c.at, nowSql),
            };
          }
        }

        // History: append-only for existing tasks so legacy history entries are never deleted
        if ((isNew || fieldTouched('history')) && Array.isArray(tk.history)) {
          const addedHistoryIds = patchInfo?.addedHistoryIds ? new Set(patchInfo.addedHistoryIds) : null;
          for (const h of tk.history) {
            if (!h || typeof h !== 'object') continue;
            if (addedHistoryIds && !addedHistoryIds.has(h.id)) continue;
            const resolved = resolveChildRowId(db, 'task_history', h.id);
            if (resolved.exists && !isFullReset) continue; // History rows are immutable once written
            upsertRowPreservingColumns(db, 'task_history', 'id', resolved.id, {
              task_id: targetId,
              user_id: h.user_id || 1,
              user_display_name: h.user_display_name || '',
              action: h.action || 'update',
              old_value: h.old_value ?? '',
              new_value: h.new_value || h.text || '',
              created_at: toSqliteDateTime(h.created_at, nowSql),
            });
          }
        }

        // Read back the authoritative relational row so _synced accurately reflects current DB state
        const liveTaskRow = db.prepare('SELECT status, due_date, assignee_id, updated_at FROM tasks WHERE id = ?').get(targetId);
        const liveAssignedRows = db.prepare('SELECT user_id FROM task_assignments WHERE task_id = ?').all(targetId);
        const liveAssignees = [];
        for (const r of liveAssignedRows) {
          if (!liveAssignees.includes(r.user_id)) liveAssignees.push(r.user_id);
        }

        const liveStatusChangedExternally =
          !fieldTouched('status_or_col') &&
          liveTaskRow?.status &&
          (!prevExt._synced ||
            String(liveTaskRow.status).toLowerCase() !== String(prevExt._synced.db_status || '').toLowerCase());

        const resolvedExtColId = fieldTouched('status_or_col')
          ? tk.column_id || tk.columnId
          : liveStatusChangedExternally
          ? pId * 100 + mapStatusToColSuffix(liveTaskRow.status)
          : prevExt.column_id ?? (tk.column_id || tk.columnId);

        const resolvedExtStatus = fieldTouched('status_or_col')
          ? tk.status
          : liveStatusChangedExternally
          ? mapStatusToFrontend(liveTaskRow.status)
          : prevExt.status ?? tk.status;

        taskExtras[targetId] = {
          ...prevExt,
          column_id: resolvedExtColId,
          status: resolvedExtStatus,
          jira_key: fieldTouched('jira_key') ? jiraName : prevExt.jira_key ?? jiraName,
          assignee_id: fieldTouched('assignees') ? assigneeId : (liveAssignees[0] ?? liveTaskRow?.assignee_id ?? assigneeId),
          minion_ids: fieldTouched('assignees') ? minionIds : (liveAssignees.length > 1 ? liveAssignees.slice(1) : prevExt.minion_ids ?? minionIds),
          created_at: prevExt.created_at || createdSql,
          start_date: fieldTouched('ext_fields') ? tk.start_date || tk.startDate || null : prevExt.start_date ?? (tk.start_date || tk.startDate || null),
          due_date: liveTaskRow?.due_date ? String(liveTaskRow.due_date).split(' ')[0].split('T')[0] : null,
          completed_at:
            fieldTouched('ext_fields') || fieldTouched('status_or_col')
              ? tk.completed_at || tk.completedAt || null
              : liveStatusChangedExternally
              ? (mapStatusToColSuffix(liveTaskRow.status) === 4 ? nowIso.slice(0, 10) : null)
              : prevExt.completed_at ?? (tk.completed_at || tk.completedAt || null),
          version: tk.version || (prevExt.version || 0) + 1,
          tag_ids: fieldTouched('ext_fields') ? tk.tag_ids || tk.tagIds || [] : prevExt.tag_ids ?? (tk.tag_ids || tk.tagIds || []),
          attachments: fieldTouched('ext_fields') ? tk.attachments || [] : prevExt.attachments ?? (tk.attachments || []),
          subtasks: fieldTouched('ext_fields') ? tk.subtasks || [] : prevExt.subtasks ?? (tk.subtasks || []),
          comment_extras: commentExtras,
          _synced: {
            db_status: liveTaskRow?.status || dbStatus,
            due_date: liveTaskRow?.due_date || null,
            assignee_id: liveTaskRow?.assignee_id ?? assigneeId,
            assignees: liveAssignees,
            updated_at: liveTaskRow?.updated_at || nowSql,
          },
        };
      }

      kvStmt.run('ext_tasks', JSON.stringify(taskExtras), nowIso);
      db.exec("DELETE FROM kv_store WHERE key = 'tasks';");
    }

    if (Array.isArray(payload.tags)) {
      kvStmt.run('ext_tags', JSON.stringify(payload.tags), nowIso);
    }

    kvStmt.run('updatedAt', JSON.stringify(nowIso), nowIso);
    db.exec('COMMIT;');
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch (e) {}
    throw err;
  }

  const snapshot = readSnapshot(db);
  return {
    updatedAt: snapshot?.updatedAt || nowIso,
    snapshot,
  };
}

module.exports = {
  initTables,
  ensurePreCoexistBackup,
  readSnapshot,
  saveSnapshot,
};
