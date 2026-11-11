const fs = require('node:fs');
const path = require('node:path');
// @ts-ignore
const { DatabaseSync } = require('node:sqlite');

function runMigration(sourceDbPath, targetDbPath = null) {
  const rootDir = __dirname;
  const targetDb = targetDbPath || path.resolve(rootDir, 'taskboard.db');
  const targetJson = path.resolve(rootDir, 'taskboard-data.json');

  if (!fs.existsSync(sourceDbPath)) {
    console.error(`[Migrator] Error: Source database file not found: ${sourceDbPath}`);
    return false;
  }

  console.log(`[Migrator] Starting migration from: ${sourceDbPath}`);
  console.log(`[Migrator] Target database: ${targetDb}`);

  // Backup target if exists
  if (fs.existsSync(targetDb) && fs.statSync(targetDb).size > 0) {
    const backupPath = path.resolve(rootDir, `taskboard-backup-${Date.now()}.db`);
    try {
      fs.copyFileSync(targetDb, backupPath);
      console.log(`[Migrator] Created backup of current DB at: ${backupPath}`);
    } catch (e) {
      console.warn(`[Migrator] Warning: Could not create backup:`, e);
    }
  }

  const oldDb = new DatabaseSync(sourceDbPath);

  // Check if it's indeed a legacy DB
  const tableRows = oldDb.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  const tableNames = new Set(tableRows.map((r) => r.name));

  const hasLegacyTasks = tableNames.has('tasks');

  if (!hasLegacyTasks) {
    console.error('[Migrator] Error: Source DB does not appear to contain a "tasks" table.');
    oldDb.close();
    return false;
  }

  // 1. Users
  const defaultUsers = [
    { id: 1, username: 'adir7', display_name: 'אדיר מור', name: 'אדיר מור', computer_username: 'adir7', computerUsername: 'adir7', computer_name: 'adir7', computerName: 'adir7', role: 'ADMIN', roleLabel: 'מנהל מערכת', email: 'adir7@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 2, username: 'ron_levi', display_name: 'רון לוי', name: 'רון לוי', computer_username: 'ron_levi', computerUsername: 'ron_levi', computer_name: 'ron_levi', computerName: 'ron_levi', role: 'TEAM_LEAD', roleLabel: 'ראש צוות', email: 'ron_levi@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 3, username: 'noa_katz', display_name: 'נועה כץ', name: 'נועה כץ', computer_username: 'noa_katz', computerUsername: 'noa_katz', computer_name: 'noa_katz', computerName: 'noa_katz', role: 'USER', roleLabel: 'חבר צוות', email: 'noa_katz@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 4, username: 'itay_mizrahi', display_name: 'איתי מזרחי', name: 'איתי מזרחי', computer_username: 'itay_mizrahi', computerUsername: 'itay_mizrahi', computer_name: 'itay_mizrahi', computerName: 'itay_mizrahi', role: 'TEAM_LEAD', roleLabel: 'ראש צוות', email: 'itay_mizrahi@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 5, username: 'maya_avraham', display_name: 'מאי אברהם', name: 'מאי אברהם', computer_username: 'maya_avraham', computerUsername: 'maya_avraham', computer_name: 'maya_avraham', computerName: 'maya_avraham', role: 'USER', roleLabel: 'חבר צוות', email: 'maya_avraham@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 6, username: 'tom_ben_david', display_name: 'תום בן דוד', name: 'תום בן דוד', computer_username: 'tom_ben_david', computerUsername: 'tom_ben_david', computer_name: 'tom_ben_david', computerName: 'tom_ben_david', role: 'TEAM_LEAD', roleLabel: 'ראש צוות', email: 'tom_ben_david@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 7, username: 'shira_goldstein', display_name: 'שירה גולדשטיין', name: 'שירה גולדשטיין', computer_username: 'shira_goldstein', computerUsername: 'shira_goldstein', computer_name: 'shira_goldstein', computerName: 'shira_goldstein', role: 'TEAM_LEAD', roleLabel: 'ראש צוות', email: 'shira_goldstein@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 8, username: 'daniel_cohen', display_name: 'דניאל כהן', name: 'דניאל כהן', computer_username: 'daniel_cohen', computerUsername: 'daniel_cohen', computer_name: 'daniel_cohen', computerName: 'daniel_cohen', role: 'USER', roleLabel: 'חבר צוות', email: 'daniel_cohen@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 9, username: 'tamar_shapiro', display_name: 'תמר שפירא', name: 'תמר שפירא', computer_username: 'tamar_shapiro', computerUsername: 'tamar_shapiro', computer_name: 'tamar_shapiro', computerName: 'tamar_shapiro', role: 'USER', roleLabel: 'חבר צוות', email: 'tamar_shapiro@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 10, username: 'guy_alon', display_name: 'גיא אלון', name: 'גיא אלון', computer_username: 'guy_alon', computerUsername: 'guy_alon', computer_name: 'guy_alon', computerName: 'guy_alon', role: 'TEAM_LEAD', roleLabel: 'ראש צוות', email: 'guy_alon@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 11, username: 'yarden_stern', display_name: 'ירדן שטרן', name: 'ירדן שטרן', computer_username: 'yarden_stern', computerUsername: 'yarden_stern', computer_name: 'yarden_stern', computerName: 'yarden_stern', role: 'TEAM_LEAD', roleLabel: 'ראש צוות', email: 'yarden_stern@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 12, username: 'tal_fridman', display_name: 'טל פרידמן', name: 'טל פרידמן', computer_username: 'tal_fridman', computerUsername: 'tal_fridman', computer_name: 'tal_fridman', computerName: 'tal_fridman', role: 'USER', roleLabel: 'חבר צוות', email: 'tal_fridman@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 13, username: 'lia_barak', display_name: 'ליה ברק', name: 'ליה ברק', computer_username: 'lia_barak', computerUsername: 'lia_barak', computer_name: 'lia_barak', computerName: 'lia_barak', role: 'USER', roleLabel: 'חבר צוות', email: 'lia_barak@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 14, username: 'omer_peretz', display_name: 'עומר פרץ', name: 'עומר פרץ', computer_username: 'omer_peretz', computerUsername: 'omer_peretz', computer_name: 'omer_peretz', computerName: 'omer_peretz', role: 'USER', roleLabel: 'חבר צוות', email: 'omer_peretz@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 15, username: 'hila_mor', display_name: 'הילה מור', name: 'הילה מור', computer_username: 'hila_mor', computerUsername: 'hila_mor', computer_name: 'hila_mor', computerName: 'hila_mor', role: 'USER', roleLabel: 'חבר צוות', email: 'hila_mor@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
    { id: 16, username: 'moran_hadad', display_name: 'מורן חדד', name: 'מורן חדד', computer_username: 'moran_hadad', computerUsername: 'moran_hadad', computer_name: 'moran_hadad', computerName: 'moran_hadad', role: 'USER', roleLabel: 'חבר צוות', email: 'moran_hadad@company.io', created_at: '2026-08-17', is_active: true, isActive: true, version: 1 },
  ];

  let users = defaultUsers;
  const userMap = {};
  for (const u of defaultUsers) {
    userMap[u.id] = u;
    userMap[u.username] = u;
  }

  if (tableNames.has('users')) {
    try {
      const dbUsers = oldDb.prepare('SELECT * FROM users').all();
      for (const du of dbUsers) {
        const existing = userMap[du.id] || userMap[du.username];
        if (existing) {
          existing.display_name = du.display_name || existing.display_name;
          existing.name = du.display_name || existing.name;
          existing.role = (du.role || existing.role).toUpperCase();
        } else {
          const nu = {
            id: du.id,
            username: du.username || `user_${du.id}`,
            display_name: du.display_name || du.username || `משתמש ${du.id}`,
            name: du.display_name || du.username || `משתמש ${du.id}`,
            computer_username: du.username || `user_${du.id}`,
            computerUsername: du.username || `user_${du.id}`,
            computer_name: du.username || `user_${du.id}`,
            computerName: du.username || `user_${du.id}`,
            role: (du.role || 'USER').toUpperCase(),
            roleLabel: du.role === 'admin' ? 'מנהל מערכת' : 'חבר צוות',
            email: du.email || `${du.username || 'user'}@company.io`,
            created_at: du.created_at || new Date().toISOString(),
            is_active: du.is_active !== 0,
            isActive: du.is_active !== 0,
            version: 1,
          };
          users.push(nu);
          userMap[nu.id] = nu;
          userMap[nu.username] = nu;
        }
      }
    } catch (e) {
      console.warn('[Migrator] Could not read users table, using defaults:', e);
    }
  }

  // 2. Teams
  let teams = [];
  const teamMeta = {
    1: { color: '#3B82F6', lead_user_id: 2, members: [1, 2, 3, 5, 14] },
    2: { color: '#8B5CF6', lead_user_id: 4, members: [1, 4, 13, 8] },
    3: { color: '#EA580C', lead_user_id: 6, members: [6, 15, 16, 8] },
    4: { color: '#E11D48', lead_user_id: 7, members: [1, 7, 12, 5] },
    5: { color: '#0D9488', lead_user_id: 10, members: [10, 8, 3] },
    6: { color: '#4F46E5', lead_user_id: 11, members: [11, 12, 9, 1] },
  };

  if (tableNames.has('teams')) {
    const rawTeams = oldDb.prepare('SELECT * FROM teams ORDER BY id ASC').all();
    teams = rawTeams.map((t) => {
      const meta = teamMeta[t.id] || { color: '#3B82F6', lead_user_id: t.created_by_id || 1, members: [1] };
      return {
        id: t.id,
        name: t.name,
        description: t.description || '',
        color: meta.color,
        lead_user_id: meta.lead_user_id,
        member_user_ids: meta.members,
        created_at: t.created_at || '2026-08-17',
      };
    });
  }

  // 3. Projects
  let projects = [];
  if (tableNames.has('projects')) {
    const rawProjects = oldDb.prepare('SELECT * FROM projects ORDER BY id ASC').all();
    projects = rawProjects.map((p) => ({
      id: p.id,
      team_id: p.team_id || 1,
      teamId: p.team_id || 1,
      name: p.name,
      key: p.key || `PRJ-${p.id}`,
      description: p.description || '',
      color: p.color || '#3B82F6',
      created_by: p.created_by_id || 1,
      created_at: p.created_at || '2026-08-17',
      updated_at: p.updated_at || '2026-08-17',
      is_archived: p.is_active === 0 ? 1 : 0,
      sort_order: p.id,
      version: 1,
      attachments: [],
    }));
  }

  // 4. Columns: 6 canonical stages per project
  const canonicalCols = [
    { suffix: 1, name: 'לביצוע', color: '#64748B', sort_order: 1 },
    { suffix: 2, name: 'בדיקות קוואס', color: '#0284C7', sort_order: 2 },
    { suffix: 3, name: 'בדיקות שילובים', color: '#7C3AED', sort_order: 3 },
    { suffix: 4, name: 'הושלם', color: '#16A34A', sort_order: 4 },
    { suffix: 5, name: 'תקלה', color: '#DC2626', sort_order: 5 },
    { suffix: 6, name: 'בוטל', color: '#94A3B8', sort_order: 6 },
  ];

  const columns = [];
  for (const p of projects) {
    for (const c of canonicalCols) {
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

  // 5. Versions
  let versions = [];
  if (tableNames.has('system_versions')) {
    const rawVersions = oldDb.prepare('SELECT * FROM system_versions ORDER BY id ASC').all();
    versions = rawVersions.map((v) => ({
      id: v.id,
      project_id: null,
      projectId: null,
      name: v.name,
      release_date: v.release_date || null,
      releaseDate: v.release_date || null,
      description: v.description || '',
      status: 'planned',
      created_at: v.created_at || '2026-08-17',
    }));
  }

  // 6. Comments
  const commentsByTask = {};
  if (tableNames.has('comments')) {
    const rawComments = oldDb.prepare('SELECT * FROM comments ORDER BY id ASC').all();
    for (const c of rawComments) {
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

  // 7. History
  const historyByTask = {};
  if (tableNames.has('task_history')) {
    const rawHistory = oldDb.prepare('SELECT * FROM task_history ORDER BY id ASC').all();
    for (const h of rawHistory) {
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

  // 8. Assignments
  const dbAssignments = {};
  if (tableNames.has('task_assignments')) {
    const rawAssignments = oldDb.prepare('SELECT * FROM task_assignments').all();
    for (const a of rawAssignments) {
      if (!dbAssignments[a.task_id]) dbAssignments[a.task_id] = [];
      dbAssignments[a.task_id].push(a.user_id);
    }
  }

  // 9. Tasks
  function mapPriority(p) {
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

  function mapStatusToColSuffix(st) {
    switch ((st || '').toLowerCase()) {
      case 'not_started': return 1;
      case 'qa_kvas':
      case 'kvas_testing': return 2;
      case 'qa_integrations':
      case 'integration_testing': return 3;
      case 'done': return 4;
      case 'issue': return 5;
      case 'cancelled': return 6;
      default: return 1;
    }
  }

  function mapStatusToName(st) {
    switch ((st || '').toLowerCase()) {
      case 'not_started': return 'לביצוע';
      case 'qa_kvas':
      case 'kvas_testing': return 'בדיקות קוואס';
      case 'qa_integrations':
      case 'integration_testing': return 'בדיקות שילובים';
      case 'done': return 'הושלם';
      case 'issue': return 'תקלה';
      case 'cancelled': return 'בוטל';
      default: return 'לביצוע';
    }
  }

  function getTagsForTask(t) {
    const jk = (t.jira_name || '').toUpperCase();
    if (jk.startsWith('CORE')) return [2, 6];
    if (jk.startsWith('KUBE')) return [2];
    if (jk.startsWith('DS')) return [1, 4];
    if (jk.startsWith('DASH')) return [1, 6];
    if (jk.startsWith('KVAS')) return [3];
    if (jk.startsWith('E2E')) return [3];
    if (jk.startsWith('SEC') || jk.startsWith('VULN')) return [5];
    if (jk.startsWith('MOB')) return [1];
    if (jk.startsWith('AI')) return [2, 6];
    return [1];
  }

  const rawTasks = oldDb.prepare('SELECT * FROM tasks ORDER BY id ASC').all();
  const tasks = rawTasks.map((t) => {
    const pId = t.project_id || 1;
    const project = projects.find((p) => p.id === pId) || projects[0];
    const tId = t.team_id || (project ? project.team_id : 1);
    const colSuffix = mapStatusToColSuffix(t.status);
    const colId = pId * 100 + colSuffix;
    const statusName = mapStatusToName(t.status);

    let assigneeId = null;
    let minionIds = [];

    if (dbAssignments[t.id] && dbAssignments[t.id].length > 0) {
      assigneeId = dbAssignments[t.id][0];
      minionIds = dbAssignments[t.id].slice(1);
    } else if (t.creator_id) {
      assigneeId = t.creator_id;
    }

    const dueDate = t.due_date ? t.due_date.split(' ')[0] : null;
    const isDone = statusName === 'הושלם';

    return {
      id: t.id,
      project_id: pId,
      projectId: pId,
      column_id: colId,
      columnId: colId,
      team_id: tId,
      teamId: tId,
      jira_key: t.jira_name || `TASK-${t.id}`,
      jiraKey: t.jira_name || `TASK-${t.id}`,
      target_version: t.target_version || '',
      targetVersion: t.target_version || '',
      title: t.title,
      description: t.description || '',
      priority: mapPriority(t.priority),
      status: statusName,
      assignee_id: assigneeId,
      assigneeId: assigneeId,
      minion_ids: minionIds,
      minionIds: minionIds,
      start_date: t.created_at ? t.created_at.split(' ')[0] : null,
      startDate: t.created_at ? t.created_at.split(' ')[0] : null,
      due_date: dueDate,
      dueDate: dueDate,
      completed_at: isDone ? (t.updated_at ? t.updated_at.split(' ')[0] : '2026-08-19') : null,
      completedAt: isDone ? (t.updated_at ? t.updated_at.split(' ')[0] : '2026-08-19') : null,
      created_by: t.creator_id || 1,
      sort_order: t.order_index !== null ? t.order_index : t.id,
      is_archived: t.is_deleted ? 1 : 0,
      version: 1,
      created_at: t.created_at || new Date().toISOString(),
      updated_at: t.updated_at || new Date().toISOString(),
      tag_ids: getTagsForTask(t),
      tagIds: getTagsForTask(t),
      attachments: [],
      subtasks: [],
      comments: commentsByTask[t.id] || [],
      history: historyByTask[t.id] || [],
    };
  });

  oldDb.close();

  const payload = {
    users,
    teams,
    projects,
    columns,
    tasks,
    versions,
    tags: [
      { id: 1, name: 'UI / Frontend', color: '#3B82F6' },
      { id: 2, name: 'Backend & Infrastructure', color: '#10B981' },
      { id: 3, name: 'QA & Testing', color: '#F59E0B' },
      { id: 4, name: 'RTL Support', color: '#8B5CF6' },
      { id: 5, name: 'Security & Auth', color: '#EF4444' },
      { id: 6, name: 'Performance', color: '#EC4899' },
    ],
    updatedAt: new Date().toISOString(),
  };

  // Write payload to target JSON backup
  fs.writeFileSync(targetJson, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`[Migrator] Saved JSON snapshot to: ${targetJson}`);

  // Save to target SQLite DB
  const newDb = new DatabaseSync(targetDb);
  newDb.exec(`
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

  const now = new Date().toISOString();
  const kvStmt = newDb.prepare('INSERT OR REPLACE INTO kv_store (key, value, updated_at) VALUES (?, ?, ?)');

  newDb.exec('BEGIN IMMEDIATE TRANSACTION;');
  try {
    // kv_store
    kvStmt.run('users', JSON.stringify(users), now);
    kvStmt.run('teams', JSON.stringify(teams), now);
    kvStmt.run('projects', JSON.stringify(projects), now);
    kvStmt.run('columns', JSON.stringify(columns), now);
    kvStmt.run('tasks', JSON.stringify(tasks), now);
    kvStmt.run('versions', JSON.stringify(versions), now);
    kvStmt.run('tags', JSON.stringify(payload.tags), now);
    kvStmt.run('updatedAt', JSON.stringify(now), now);

    // Relational tables
    newDb.exec('DELETE FROM users;');
    const uStmt = newDb.prepare('INSERT OR REPLACE INTO users (id, username, display_name, role, computer_username, is_active, data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const u of users) {
      uStmt.run(u.id, u.username || '', u.name || u.display_name || '', u.role || 'USER', u.computer_username || '', u.is_active ? 1 : 0, JSON.stringify(u), now);
    }

    newDb.exec('DELETE FROM teams;');
    const tmStmt = newDb.prepare('INSERT OR REPLACE INTO teams (id, name, color, data, updated_at) VALUES (?, ?, ?, ?, ?)');
    for (const t of teams) {
      tmStmt.run(t.id, t.name || '', t.color || '', JSON.stringify(t), now);
    }

    newDb.exec('DELETE FROM projects;');
    const prjStmt = newDb.prepare('INSERT OR REPLACE INTO projects (id, team_id, name, key, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)');
    for (const p of projects) {
      prjStmt.run(p.id, p.team_id || 1, p.name || '', p.key || '', JSON.stringify(p), now);
    }

    newDb.exec('DELETE FROM columns;');
    const colStmt = newDb.prepare('INSERT OR REPLACE INTO columns (id, project_id, name, sort_order, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)');
    for (const c of columns) {
      colStmt.run(c.id, c.project_id || 1, c.name || '', c.sort_order || 1, JSON.stringify(c), now);
    }

    newDb.exec('DELETE FROM tasks;');
    const tkStmt = newDb.prepare('INSERT OR REPLACE INTO tasks (id, project_id, column_id, title, status, priority, assignee_id, data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const tk of tasks) {
      tkStmt.run(tk.id, tk.project_id || 1, tk.column_id || 1, tk.title || '', tk.status || '', tk.priority || 'MEDIUM', tk.assignee_id || null, JSON.stringify(tk), now);
    }

    newDb.exec('DELETE FROM versions;');
    const vStmt = newDb.prepare('INSERT OR REPLACE INTO versions (id, name, status, data, updated_at) VALUES (?, ?, ?, ?, ?)');
    for (const v of versions) {
      vStmt.run(v.id, v.name || '', v.status || 'UNRELEASED', JSON.stringify(v), now);
    }

    newDb.exec('COMMIT;');
  } catch (err) {
    try { newDb.exec('ROLLBACK;'); } catch (rb) {}
    newDb.close();
    throw err;
  }

  newDb.close();
  console.log(`[Migrator] SUCCESS! Converted:`);
  console.log(`  - ${tasks.length} tasks`);
  console.log(`  - ${users.length} users`);
  console.log(`  - ${teams.length} teams`);
  console.log(`  - ${projects.length} projects`);
  console.log(`  - ${columns.length} columns`);
  console.log(`  - ${versions.length} release versions`);
  return true;
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const src = args[0] || path.resolve(__dirname, 'kanban.db');
  runMigration(src);
}

module.exports = { runMigration };
