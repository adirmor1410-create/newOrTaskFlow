const fs = require('node:fs');
const path = require('node:path');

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

function mapPriorityToDb(p) {
  switch ((p || '').toUpperCase()) {
    case 'CRITICAL':
      return 'very_important';
    case 'HIGH':
      return 'important';
    case 'MEDIUM':
      return 'medium';
    case 'LOW':
    default:
      return 'not_important';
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

function mapStatusToDb(st) {
  const suffix = mapStatusToColSuffix(st);
  return (CANONICAL_COLS.find((c) => c.suffix === suffix) || CANONICAL_COLS[0]).dbStatus;
}

function normalizeRoleToFrontend(role) {
  const upper = (role || 'USER').toUpperCase();
  if (upper === 'ADMIN') return 'ADMIN';
  if (upper === 'TEAM_LEAD') return 'TEAM_LEAD';
  return 'USER';
}

function normalizeRoleToDb(role) {
  const upper = (role || 'USER').toUpperCase();
  if (upper === 'ADMIN') return 'admin';
  if (upper === 'TEAM_LEAD') return 'team_lead';
  return 'user';
}

function getTableColumns(db, tableName) {
  try {
    const rows = db.prepare(`PRAGMA table_info(${tableName})`).all();
    return new Set(rows.map((r) => r.name));
  } catch (e) {
    return new Set();
  }
}

function getExistingTables(db) {
  const rows = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  return new Set(rows.map((r) => r.name));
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

function initTables(db) {
  // Create legacy-compatible core tables if missing, plus kv_store for new-feature extensions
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

function buildInsert(db, tableName, columnValues) {
  const existingCols = getTableColumns(db, tableName);
  const cols = [];
  const vals = [];
  for (const [col, val] of Object.entries(columnValues)) {
    if (existingCols.has(col)) {
      cols.push(col);
      vals.push(val);
    }
  }
  if (cols.length === 0) return;
  const placeholders = cols.map(() => '?').join(', ');
  db.prepare(`INSERT OR REPLACE INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders})`).run(...vals);
}

function readSnapshot(db) {
  initTables(db);
  const tables = getExistingTables(db);
  const extras = readExtras(db, tables);

  const userExtras = extras.ext_users || {};
  const teamExtras = extras.ext_teams || {};
  const projExtras = extras.ext_projects || {};
  const taskExtras = extras.ext_tasks || {};
  const verExtras = extras.ext_versions || {};

  // 1. Users
  const rawUsers = tables.has('users') ? db.prepare('SELECT * FROM users ORDER BY id ASC').all() : [];
  if (rawUsers.length === 0 && Array.isArray(extras.users) && extras.users.length > 0) {
    // One-time fallback if DB only had kv_store data from earlier version
    return extras;
  }
  if (rawUsers.length === 0 && (!tables.has('tasks') || db.prepare('SELECT count(*) as c FROM tasks').get().c === 0)) {
    return null;
  }

  const users = rawUsers.map((u) => {
    const ext = userExtras[u.id] || {};
    const role = normalizeRoleToFrontend(u.role);
    const compUser = ext.computer_username || u.computer_username || u.username || `user_${u.id}`;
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
      roleLabel: ext.roleLabel || ROLE_LABELS[role] || 'חבר צוות',
      email: ext.email || u.email || `${u.username || 'user'}@company.io`,
      created_at: u.created_at || ext.created_at || '2026-08-17',
      is_active: u.is_active !== 0,
      isActive: u.is_active !== 0,
      version: ext.version || 1,
    };
  });

  // 2. Teams
  const rawTeams = tables.has('teams') ? db.prepare('SELECT * FROM teams ORDER BY id ASC').all() : [];
  const kvTeamsById = {};
  if (Array.isArray(extras.teams)) {
    for (const kt of extras.teams) {
      if (kt && kt.id !== undefined) kvTeamsById[kt.id] = kt;
    }
  }
  const teams = rawTeams.map((t) => {
    const ext = teamExtras[t.id] || {};
    const kvT = kvTeamsById[t.id] || {};
    return {
      id: t.id,
      name: t.name,
      description: ext.description ?? t.description ?? kvT.description ?? '',
      color: ext.color || t.color || kvT.color || '#3B82F6',
      lead_user_id: ext.lead_user_id ?? t.created_by_id ?? kvT.lead_user_id ?? 1,
      member_user_ids: Array.isArray(ext.member_user_ids)
        ? ext.member_user_ids
        : (Array.isArray(kvT.member_user_ids) ? kvT.member_user_ids : [1]),
      created_at: t.created_at || kvT.created_at || '2026-08-17',
    };
  });

  // 3. Projects
  const rawProjects = tables.has('projects') ? db.prepare('SELECT * FROM projects ORDER BY id ASC').all() : [];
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
      description: ext.description ?? p.description ?? kvP.description ?? '',
      color: ext.color || p.color || kvP.color || '#3B82F6',
      created_by: p.created_by_id || 1,
      created_at: p.created_at || kvP.created_at || '2026-08-17',
      updated_at: p.updated_at || kvP.updated_at || '2026-08-17',
      is_archived: ext.is_archived ?? (p.is_active === 0 ? 1 : 0),
      sort_order: ext.sort_order ?? p.id,
      version: ext.version ?? 1,
      attachments: ext.attachments || [],
    };
  });

  // 4. Columns (use saved custom columns if present, else canonical 6 per project)
  let columns = Array.isArray(extras.ext_columns) ? extras.ext_columns : [];
  if (columns.length === 0) {
    for (const p of projects) {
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

  // 5. Versions (read from system_versions, fallback to versions table if present)
  let rawVersions = [];
  if (tables.has('system_versions')) {
    rawVersions = db.prepare('SELECT * FROM system_versions ORDER BY id ASC').all();
  }
  const versions = rawVersions.map((v) => {
    const ext = verExtras[v.id] || {};
    return {
      id: v.id,
      project_id: ext.project_id ?? null,
      projectId: ext.project_id ?? null,
      name: v.name,
      release_date: v.release_date || null,
      releaseDate: v.release_date || null,
      description: v.description || '',
      status: ext.status || 'planned',
      created_at: v.created_at || '2026-08-17',
    };
  });

  // 6. Assignments, Comments, History
  const assignmentsByTask = {};
  if (tables.has('task_assignments')) {
    for (const a of db.prepare('SELECT * FROM task_assignments').all()) {
      if (!assignmentsByTask[a.task_id]) assignmentsByTask[a.task_id] = [];
      assignmentsByTask[a.task_id].push(a.user_id);
    }
  }

  const commentsByTask = {};
  if (tables.has('comments')) {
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
  if (tables.has('task_history')) {
    for (const h of db.prepare('SELECT * FROM task_history ORDER BY id ASC').all()) {
      if (!historyByTask[h.task_id]) historyByTask[h.task_id] = [];
      historyByTask[h.task_id].push({
        id: h.id,
        task_id: h.task_id,
        user_id: h.user_id,
        action: h.action,
        old_value: h.old_value,
        new_value: h.new_value,
        text: h.new_value || `${h.user_display_name || 'משתמש'} ביצע ${h.action}`,
        created_at: h.created_at,
      });
    }
  }

  // 7. Tasks
  const rawTasks = tables.has('tasks') ? db.prepare('SELECT * FROM tasks ORDER BY id ASC').all() : [];
  const kvTasksById = {};
  if (Array.isArray(extras.tasks)) {
    for (const kt of extras.tasks) {
      if (kt && kt.id !== undefined) kvTasksById[kt.id] = kt;
    }
  }
  const tasks = rawTasks.map((t) => {
    const ext = taskExtras[t.id] || {};
    let parsedData = null;
    if (typeof t.data === 'string' && t.data.trim()) {
      try {
        parsedData = JSON.parse(t.data);
      } catch (e) {}
    }
    const hasSavedExt = Object.prototype.hasOwnProperty.call(taskExtras, String(t.id));
    const kvTask = (!parsedData && !hasSavedExt) ? (kvTasksById[t.id] || {}) : {};

    const pId = t.project_id || 1;
    const project = projects.find((p) => p.id === pId) || projects[0];
    const tId = t.team_id || (project ? project.team_id : 1);
    const colSuffix = mapStatusToColSuffix(t.status);
    const colId = ext.column_id || t.column_id || parsedData?.column_id || (pId * 100 + colSuffix);
    const statusName = ext.status || parsedData?.status || mapStatusToFrontend(t.status);

    const assigned = assignmentsByTask[t.id] || [];
    let assigneeId;
    if (Object.prototype.hasOwnProperty.call(ext, 'assignee_id')) {
      assigneeId = ext.assignee_id;
    } else if (parsedData && Object.prototype.hasOwnProperty.call(parsedData, 'assignee_id')) {
      assigneeId = parsedData.assignee_id;
    } else {
      assigneeId = assigned.length > 0 ? assigned[0] : (t.assignee_id ?? t.creator_id ?? null);
    }

    const minionIds = Array.isArray(ext.minion_ids)
      ? ext.minion_ids
      : Array.isArray(parsedData?.minion_ids)
      ? parsedData.minion_ids
      : (assigned.length > 1 ? assigned.slice(1) : (kvTask.minion_ids || []));

    const rawDue = Object.prototype.hasOwnProperty.call(ext, 'due_date')
      ? ext.due_date
      : (parsedData ? (parsedData.due_date ?? null) : (t.due_date ?? kvTask.due_date ?? null));
    const dueDate = rawDue ? String(rawDue).split(' ')[0].split('T')[0] : null;
    const isDone = statusName === 'הושלם';
    const preservedCreatedAt = t.created_at || ext.created_at || parsedData?.created_at || kvTask.created_at || null;
    const preservedUpdatedAt = t.updated_at || parsedData?.updated_at || kvTask.updated_at || preservedCreatedAt || null;
    const rawStart = Object.prototype.hasOwnProperty.call(ext, 'start_date')
      ? ext.start_date
      : (parsedData?.start_date ?? kvTask.start_date ?? (preservedCreatedAt ? String(preservedCreatedAt).split(' ')[0].split('T')[0] : null));

    const commentExtraMap = ext.comment_extras || {};
    const parsedCommentMap = {};
    if (Array.isArray(parsedData?.comments)) {
      for (const pc of parsedData.comments) {
        if (pc && pc.id !== undefined) parsedCommentMap[pc.id] = pc;
      }
    }
    const baseComments = hasSavedExt || parsedData
      ? (Array.isArray(parsedData?.comments) ? parsedData.comments : (commentsByTask[t.id] || []))
      : ((commentsByTask[t.id] && commentsByTask[t.id].length > 0) ? commentsByTask[t.id] : (kvTask.comments || []));
    const mergedComments = baseComments.map((c) => {
      const ce = commentExtraMap[c.id] || parsedCommentMap[c.id] || {};
      return {
        ...c,
        image_url: c.image_url ?? ce.image_url,
        image_name: c.image_name ?? ce.image_name,
        is_edited: c.is_edited ?? ce.is_edited ?? false,
        updated_at: c.updated_at ?? ce.updated_at ?? c.created_at,
      };
    });

    const resolvedHistory = (hasSavedExt || parsedData)
      ? (Array.isArray(parsedData?.history) ? parsedData.history : (historyByTask[t.id] || []))
      : ((historyByTask[t.id] && historyByTask[t.id].length > 0) ? historyByTask[t.id] : (kvTask.history || []));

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
      completed_at: Object.prototype.hasOwnProperty.call(ext, 'completed_at')
        ? ext.completed_at
        : (parsedData ? (parsedData.completed_at ?? null) : (isDone && preservedUpdatedAt ? String(preservedUpdatedAt).split(' ')[0].split('T')[0] : null)),
      completedAt: Object.prototype.hasOwnProperty.call(ext, 'completed_at')
        ? ext.completed_at
        : (parsedData ? (parsedData.completed_at ?? null) : (isDone && preservedUpdatedAt ? String(preservedUpdatedAt).split(' ')[0].split('T')[0] : null)),
      created_by: t.creator_id || parsedData?.created_by || 1,
      sort_order: t.order_index !== null && t.order_index !== undefined ? t.order_index : (parsedData?.sort_order ?? t.id),
      is_archived: t.is_deleted ? 1 : (parsedData?.is_archived ? 1 : 0),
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

  // If system_versions is empty and no custom ext_versions exist yet, derive versions from tasks
  if (versions.length === 0 && !extras.ext_versions) {
    const seen = new Set();
    let vId = 1;
    for (const tk of tasks) {
      const tv = (tk.target_version || '').trim();
      if (tv && !seen.has(tv)) {
        seen.add(tv);
        versions.push({
          id: vId++,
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
  }

  return {
    users,
    teams,
    projects,
    columns,
    tasks,
    versions,
    tags: Array.isArray(extras.ext_tags) ? extras.ext_tags : DEFAULT_TAGS,
    updatedAt: extras.updatedAt || new Date().toISOString(),
  };
}

function saveSnapshot(db, payload) {
  initTables(db);
  const now = new Date().toISOString();
  const kvStmt = db.prepare('INSERT OR REPLACE INTO kv_store (key, value, updated_at) VALUES (?, ?, ?)');

  db.exec('BEGIN IMMEDIATE TRANSACTION;');
  try {
    if (Array.isArray(payload.users)) {
      db.exec('DELETE FROM users;');
      const userExtras = {};
      for (const u of payload.users) {
        const compUser = u.computer_username || u.computerUsername || u.computer_name || u.username || '';
        buildInsert(db, 'users', {
          id: u.id,
          username: u.username || compUser || `user_${u.id}`,
          display_name: u.name || u.display_name || '',
          role: normalizeRoleToDb(u.role),
          computer_username: compUser,
          email: u.email || `${u.username || 'user'}@company.io`,
          created_at: u.created_at || now,
          is_active: u.is_active !== false ? 1 : 0,
        });
        userExtras[u.id] = {
          computer_username: compUser,
          email: u.email || `${u.username || 'user'}@company.io`,
          roleLabel: u.roleLabel,
          created_at: u.created_at || now,
          version: u.version || 1,
        };
      }
      kvStmt.run('ext_users', JSON.stringify(userExtras), now);
      db.exec("DELETE FROM kv_store WHERE key = 'users';");
    }

    if (Array.isArray(payload.teams)) {
      db.exec('DELETE FROM teams;');
      const teamExtras = {};
      for (const t of payload.teams) {
        buildInsert(db, 'teams', {
          id: t.id,
          name: t.name || '',
          description: t.description || '',
          color: t.color || '#3B82F6',
          created_by_id: t.lead_user_id || 1,
          created_at: t.created_at || now,
        });
        teamExtras[t.id] = {
          description: t.description || '',
          color: t.color || '#3B82F6',
          lead_user_id: t.lead_user_id,
          member_user_ids: t.member_user_ids || [],
        };
      }
      kvStmt.run('ext_teams', JSON.stringify(teamExtras), now);
      db.exec("DELETE FROM kv_store WHERE key = 'teams';");
    }

    if (Array.isArray(payload.projects)) {
      db.exec('DELETE FROM projects;');
      const projExtras = {};
      for (const p of payload.projects) {
        buildInsert(db, 'projects', {
          id: p.id,
          team_id: p.team_id || p.teamId || 1,
          name: p.name || '',
          key: p.key || '',
          description: p.description || '',
          color: p.color || '#3B82F6',
          created_by_id: p.created_by || 1,
          created_at: p.created_at || now,
          updated_at: p.updated_at || now,
          is_active: p.is_archived ? 0 : 1,
        });
        projExtras[p.id] = {
          description: p.description || '',
          color: p.color || '#3B82F6',
          is_archived: p.is_archived ? 1 : 0,
          sort_order: p.sort_order,
          version: p.version || 1,
          attachments: p.attachments || [],
        };
      }
      kvStmt.run('ext_projects', JSON.stringify(projExtras), now);
      db.exec("DELETE FROM kv_store WHERE key = 'projects';");
    }

    if (Array.isArray(payload.columns)) {
      kvStmt.run('ext_columns', JSON.stringify(payload.columns), now);
      db.exec("DELETE FROM kv_store WHERE key = 'columns';");
    }

    if (Array.isArray(payload.versions)) {
      db.exec('DELETE FROM system_versions;');
      const verExtras = {};
      for (const v of payload.versions) {
        buildInsert(db, 'system_versions', {
          id: v.id,
          name: v.name || '',
          release_date: v.release_date || v.releaseDate || null,
          description: v.description || '',
          created_at: v.created_at || now,
        });
        verExtras[v.id] = {
          project_id: v.project_id ?? v.projectId ?? null,
          status: v.status || 'planned',
        };
      }
      kvStmt.run('ext_versions', JSON.stringify(verExtras), now);
      db.exec("DELETE FROM kv_store WHERE key = 'versions';");
    }

    if (Array.isArray(payload.tasks)) {
      db.exec('DELETE FROM tasks;');
      db.exec('DELETE FROM task_assignments;');
      db.exec('DELETE FROM comments;');
      db.exec('DELETE FROM task_history;');

      const taskExtras = {};
      let nextCommentId = 1;
      let nextHistoryId = 1;

      for (const tk of payload.tasks) {
        const pId = tk.project_id || tk.projectId || 1;
        const tId = tk.team_id || tk.teamId || 1;
        const assigneeId = tk.assignee_id !== undefined ? tk.assignee_id : (tk.assigneeId ?? null);
        const minionIds = Array.isArray(tk.minion_ids || tk.minionIds) ? (tk.minion_ids || tk.minionIds) : [];

        buildInsert(db, 'tasks', {
          id: tk.id,
          project_id: pId,
          column_id: tk.column_id || tk.columnId || 1,
          team_id: tId,
          jira_name: tk.jira_key || tk.jiraKey || `TASK-${tk.id}`,
          target_version: tk.target_version || tk.targetVersion || '',
          title: tk.title || '',
          description: tk.description || '',
          priority: mapPriorityToDb(tk.priority),
          status: mapStatusToDb(tk.status),
          assignee_id: assigneeId,
          creator_id: tk.created_by || 1,
          due_date: tk.due_date || tk.dueDate || null,
          order_index: tk.sort_order ?? tk.id,
          is_deleted: tk.is_archived ? 1 : 0,
          created_at: tk.created_at || now,
          updated_at: tk.updated_at || now,
          data: JSON.stringify(tk),
        });

        // Assignments (primary assignee first, then minions)
        const allAssignees = [];
        if (assigneeId) allAssignees.push(assigneeId);
        for (const mId of minionIds) {
          if (mId && !allAssignees.includes(mId)) allAssignees.push(mId);
        }
        for (const uId of allAssignees) {
          buildInsert(db, 'task_assignments', { task_id: tk.id, user_id: uId });
        }

        // Comments
        const commentExtras = {};
        if (Array.isArray(tk.comments)) {
          for (const c of tk.comments) {
            const cId = typeof c.id === 'number' ? c.id : nextCommentId++;
            if (cId >= nextCommentId) nextCommentId = cId + 1;
            buildInsert(db, 'comments', {
              id: cId,
              task_id: tk.id,
              user_id: c.user_id || c.userId || 1,
              content: c.text || c.content || '',
              created_at: c.created_at || c.at || now,
            });
            commentExtras[cId] = {
              image_url: c.image_url,
              image_name: c.image_name,
              is_edited: Boolean(c.is_edited),
              updated_at: c.updated_at || c.created_at || c.at || now,
            };
          }
        }

        // History
        if (Array.isArray(tk.history)) {
          for (const h of tk.history) {
            const hId = typeof h.id === 'number' ? h.id : nextHistoryId++;
            if (hId >= nextHistoryId) nextHistoryId = hId + 1;
            buildInsert(db, 'task_history', {
              id: hId,
              task_id: tk.id,
              user_id: h.user_id || 1,
              user_display_name: h.user_display_name || '',
              action: h.action || 'update',
              old_value: h.old_value || '',
              new_value: h.new_value || h.text || '',
              created_at: h.created_at || now,
            });
          }
        }

        taskExtras[tk.id] = {
          column_id: tk.column_id || tk.columnId,
          status: tk.status,
          jira_key: tk.jira_key || tk.jiraKey,
          assignee_id: assigneeId,
          minion_ids: minionIds,
          created_at: tk.created_at || null,
          start_date: tk.start_date || tk.startDate || null,
          due_date: tk.due_date || tk.dueDate || null,
          completed_at: tk.completed_at || tk.completedAt || null,
          version: tk.version || 1,
          tag_ids: tk.tag_ids || tk.tagIds || [],
          attachments: tk.attachments || [],
          subtasks: tk.subtasks || [],
          comment_extras: commentExtras,
        };
      }
      kvStmt.run('ext_tasks', JSON.stringify(taskExtras), now);
      db.exec("DELETE FROM kv_store WHERE key = 'tasks';");
    }

    if (Array.isArray(payload.tags)) {
      kvStmt.run('ext_tags', JSON.stringify(payload.tags), now);
    }

    kvStmt.run('updatedAt', JSON.stringify(now), now);
    db.exec('COMMIT;');
    return now;
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch (e) {}
    throw err;
  }
}

module.exports = {
  initTables,
  readSnapshot,
  saveSnapshot,
};
