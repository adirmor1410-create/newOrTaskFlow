import type { User, Task, Project, Team, Column, ProjectVersion } from './mock';

export const STORAGE_KEYS = {
  USERS: 'jira_users',
  TASKS: 'jira_tasks',
  PROJECTS: 'jira_projects',
  TEAMS: 'jira_teams',
  COLUMNS: 'jira_columns',
  VERSIONS: 'jira_versions',
  ACTIVE_NAV: 'jira_active_nav',
  SELECTED_TEAM_ID: 'jira_selected_team_id',
  SELECTED_PROJECT_ID: 'jira_selected_project_id',
  ACTIVE_PROJECT_VIEW: 'jira_active_project_view',
  CURRENT_USER_ID: 'jira_current_user_id',
  LOCAL_COMPUTER_USERNAME: 'jira_local_computer_username',
} as const;

export interface DiskSnapshot {
  users?: User[];
  tasks?: Task[];
  projects?: Project[];
  teams?: Team[];
  columns?: Column[];
  versions?: ProjectVersion[];
  updatedAt?: string;
}

/**
 * Checks whether a given computer username or username matches the configured ADMIN in environment variables
 */
export function isConfiguredAdmin(usernameOrComputerUser?: string): boolean {
  if (!usernameOrComputerUser) return false;
  const envAdmin = (import.meta.env.VITE_ADMIN_USERNAME || 'adir7').toLowerCase();
  const allowed = envAdmin.split(',').map((s: string) => s.trim().toLowerCase());
  const target = usernameOrComputerUser.trim().toLowerCase();
  return allowed.includes(target);
}

/**
 * Generic safe JSON loader from localStorage
 */
export function loadFromLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch (err) {
    console.warn(`[TaskBoard Storage] Failed loading key "${key}":`, err);
    return fallback;
  }
}

/**
 * Generic safe JSON saver to localStorage
 */
export function saveToLocalStorage<T>(
  key: string,
  value: T,
  options?: { skipDiskSync?: boolean }
): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (!options?.skipDiskSync) {
      scheduleDiskSync();
    }
  } catch (err) {
    console.error(`[TaskBoard Storage] Failed saving key "${key}":`, err);
  }
}

/**
 * Enforces admin elevation for any user whose computer_username or username matches VITE_ADMIN_USERNAME
 */
export function enforceAdminPrivileges(users: User[]): User[] {
  return users.map((u) => {
    const isTargetAdmin =
      isConfiguredAdmin(u.computer_username) ||
      isConfiguredAdmin(u.computerUsername) ||
      isConfiguredAdmin(u.computer_name) ||
      isConfiguredAdmin(u.computerName) ||
      isConfiguredAdmin(u.username);

    if (isTargetAdmin && u.role !== 'ADMIN') {
      return {
        ...u,
        role: 'ADMIN',
        roleLabel: 'מנהל מערכת',
        version: (u.version || 1) + 1,
      };
    }
    return u;
  });
}

// Debounced background sync to local disk storage via Vite/Production API endpoint
let syncTimeout: any = null;
let hasHydratedFromDisk = false;
let lastConfirmedDiskTimestamp = '';
let isSyncInFlight = false;
let lastDiskSnapshot: DiskSnapshot | null = null;
let mergedSnapshotListener: ((snapshot: DiskSnapshot) => void) | null = null;

export function markDiskHydrated() {
  hasHydratedFromDisk = true;
}

export function isDiskHydrated() {
  return hasHydratedFromDisk;
}

export function hasPendingDiskSync() {
  return Boolean(syncTimeout) || isSyncInFlight;
}

export function getLastConfirmedDiskTimestamp() {
  return lastConfirmedDiskTimestamp;
}

export function setLastConfirmedDiskTimestamp(ts: string) {
  if (ts) lastConfirmedDiskTimestamp = ts;
}

export function setLastDiskSnapshot(snapshot: DiskSnapshot | null) {
  if (!snapshot) {
    lastDiskSnapshot = null;
    return;
  }
  try {
    lastDiskSnapshot = JSON.parse(
      JSON.stringify({
        users: snapshot.users || [],
        teams: snapshot.teams || [],
        projects: snapshot.projects || [],
        columns: snapshot.columns || [],
        tasks: snapshot.tasks || [],
        versions: snapshot.versions || [],
        updatedAt: snapshot.updatedAt || '',
      })
    );
  } catch (e) {
    lastDiskSnapshot = snapshot;
  }
}

export function onMergedSnapshotFromSave(handler: ((snapshot: DiskSnapshot) => void) | null) {
  mergedSnapshotListener = handler;
}

function diffEntityList<T extends { id: number }>(
  currentList: T[] | null | undefined,
  baseList: T[] | null | undefined,
  serialize: (item: T) => string = (item) => JSON.stringify(item)
) {
  const created: number[] = [];
  const updated: number[] = [];
  const deleted: number[] = [];

  const curr = currentList || [];
  const base = baseList || [];
  const baseMap = new Map<number, T>();
  for (const b of base) baseMap.set(b.id, b);

  const seenIds = new Set<number>();
  for (const item of curr) {
    seenIds.add(item.id);
    const prev = baseMap.get(item.id);
    if (!prev) {
      created.push(item.id);
    } else if (serialize(item) !== serialize(prev)) {
      updated.push(item.id);
    }
  }

  for (const b of base) {
    if (!seenIds.has(b.id)) {
      deleted.push(b.id);
    }
  }

  return { created, updated, deleted };
}

function computeTaskDiffs(currentTasks: Task[] | null | undefined, baseTasks: Task[] | null | undefined) {
  const created: number[] = [];
  const updated: number[] = [];
  const deleted: number[] = [];
  const taskPatches: Record<
    number,
    {
      changedFields: string[];
      deletedCommentIds: number[];
      dirtyCommentIds: number[];
      addedHistoryIds: number[];
    }
  > = {};

  const curr = currentTasks || [];
  const base = baseTasks || [];
  const baseMap = new Map<number, Task>();
  for (const b of base) baseMap.set(b.id, b);

  const seenIds = new Set<number>();
  for (const tk of curr) {
    seenIds.add(tk.id);
    const prev = baseMap.get(tk.id);
    if (!prev) {
      created.push(tk.id);
      continue;
    }

    const changedFields: string[] = [];
    if (
      (tk.project_id ?? tk.projectId) !== (prev.project_id ?? prev.projectId) ||
      (tk.team_id ?? tk.teamId) !== (prev.team_id ?? prev.teamId)
    ) {
      changedFields.push('project_or_team');
    }
    if (
      tk.status !== prev.status ||
      (tk.column_id ?? tk.columnId) !== (prev.column_id ?? prev.columnId)
    ) {
      changedFields.push('status_or_col');
    }
    if ((tk.jira_key ?? tk.jiraKey ?? '') !== (prev.jira_key ?? prev.jiraKey ?? '')) {
      changedFields.push('jira_key');
    }
    if ((tk.target_version ?? tk.targetVersion ?? '') !== (prev.target_version ?? prev.targetVersion ?? '')) {
      changedFields.push('target_version');
    }
    if (tk.title !== prev.title) {
      changedFields.push('title');
    }
    if ((tk.description ?? '') !== (prev.description ?? '')) {
      changedFields.push('description');
    }
    if (tk.priority !== prev.priority) {
      changedFields.push('priority');
    }
    if (
      (tk.assignee_id ?? tk.assigneeId ?? null) !== (prev.assignee_id ?? prev.assigneeId ?? null) ||
      JSON.stringify(tk.minion_ids ?? tk.minionIds ?? []) !==
        JSON.stringify(prev.minion_ids ?? prev.minionIds ?? [])
    ) {
      changedFields.push('assignees');
    }
    if ((tk.due_date ?? tk.dueDate ?? null) !== (prev.due_date ?? prev.dueDate ?? null)) {
      changedFields.push('due_date');
    }
    if ((tk.sort_order ?? tk.id) !== (prev.sort_order ?? prev.id)) {
      changedFields.push('sort_order');
    }
    if (Boolean(tk.is_archived) !== Boolean(prev.is_archived)) {
      changedFields.push('is_archived');
    }
    if (
      (tk.start_date ?? tk.startDate ?? null) !== (prev.start_date ?? prev.startDate ?? null) ||
      (tk.completed_at ?? tk.completedAt ?? null) !== (prev.completed_at ?? prev.completedAt ?? null) ||
      JSON.stringify(tk.tag_ids ?? tk.tagIds ?? []) !== JSON.stringify(prev.tag_ids ?? prev.tagIds ?? []) ||
      JSON.stringify(tk.subtasks ?? []) !== JSON.stringify(prev.subtasks ?? []) ||
      JSON.stringify(tk.attachments ?? []) !== JSON.stringify(prev.attachments ?? [])
    ) {
      changedFields.push('ext_fields');
    }

    // Comments diff
    const prevComments = prev.comments || [];
    const currComments = tk.comments || [];
    const prevCommentMap = new Map<number, any>();
    for (const pc of prevComments) {
      if (pc && pc.id !== undefined) prevCommentMap.set(pc.id, pc);
    }
    const currCommentIds = new Set<number>();
    const dirtyCommentIds: number[] = [];
    for (const cc of currComments) {
      if (!cc || cc.id === undefined) continue;
      currCommentIds.add(cc.id);
      const oldC = prevCommentMap.get(cc.id);
      if (
        !oldC ||
        oldC.text !== cc.text ||
        oldC.image_url !== cc.image_url ||
        Boolean(oldC.is_edited) !== Boolean(cc.is_edited)
      ) {
        dirtyCommentIds.push(cc.id);
      }
    }
    const deletedCommentIds: number[] = [];
    for (const pc of prevComments) {
      if (pc && pc.id !== undefined && !currCommentIds.has(pc.id)) {
        deletedCommentIds.push(pc.id);
      }
    }
    if (dirtyCommentIds.length > 0 || deletedCommentIds.length > 0) {
      changedFields.push('comments');
    }

    // History diff (append-only)
    const prevHistIds = new Set<number>();
    for (const ph of prev.history || []) {
      if (ph && typeof ph === 'object' && (ph as any).id !== undefined) {
        prevHistIds.add((ph as any).id);
      }
    }
    const addedHistoryIds: number[] = [];
    for (const ch of tk.history || []) {
      if (ch && typeof ch === 'object' && (ch as any).id !== undefined && !prevHistIds.has((ch as any).id)) {
        addedHistoryIds.push((ch as any).id);
      }
    }
    if (addedHistoryIds.length > 0) {
      changedFields.push('history');
    }

    if (changedFields.length > 0) {
      updated.push(tk.id);
      taskPatches[tk.id] = {
        changedFields,
        deletedCommentIds,
        dirtyCommentIds,
        addedHistoryIds,
      };
    }
  }

  for (const b of base) {
    if (!seenIds.has(b.id)) {
      deleted.push(b.id);
    }
  }

  return { created, updated, deleted, taskPatches };
}

function buildSyncMeta(
  payload: {
    users: User[] | null;
    teams: Team[] | null;
    projects: Project[] | null;
    columns: Column[] | null;
    versions: ProjectVersion[] | null;
    tasks: Task[] | null;
  },
  base: DiskSnapshot | null,
  isFullReset: boolean
) {
  if (isFullReset) {
    return { syncMeta: { isFullReset: true }, hasChanges: true };
  }
  if (!base) {
    // First-time seed into a brand-new empty DB: non-destructive upsert without deleting anything
    return { syncMeta: null, hasChanges: true };
  }

  const uDiff = diffEntityList(payload.users, base.users, (u) =>
    JSON.stringify([
      u.username,
      u.name || u.display_name,
      u.role,
      u.computer_username || u.computerUsername,
      u.email,
      u.is_active !== false,
    ])
  );
  const tmDiff = diffEntityList(payload.teams, base.teams, (t) =>
    JSON.stringify([t.name, t.description, t.color, t.lead_user_id, t.member_user_ids])
  );
  const pDiff = diffEntityList(payload.projects, base.projects, (p) =>
    JSON.stringify([
      p.team_id || p.teamId,
      p.name,
      p.key,
      p.description,
      p.color,
      p.is_archived,
      p.sort_order,
      p.attachments,
    ])
  );
  const cDiff = diffEntityList(payload.columns, base.columns, (c) =>
    JSON.stringify([c.project_id || c.projectId, c.name, c.color, c.sort_order])
  );
  const vDiff = diffEntityList(payload.versions, base.versions, (v) =>
    JSON.stringify([v.name, v.release_date ?? v.releaseDate, v.description, v.status, v.project_id ?? v.projectId])
  );
  const tkDiff = computeTaskDiffs(payload.tasks, base.tasks);

  const hasChanges =
    uDiff.created.length + uDiff.updated.length + uDiff.deleted.length > 0 ||
    tmDiff.created.length + tmDiff.updated.length + tmDiff.deleted.length > 0 ||
    pDiff.created.length + pDiff.updated.length + pDiff.deleted.length > 0 ||
    cDiff.created.length + cDiff.updated.length + cDiff.deleted.length > 0 ||
    vDiff.created.length + vDiff.updated.length + vDiff.deleted.length > 0 ||
    tkDiff.created.length + tkDiff.updated.length + tkDiff.deleted.length > 0;

  return {
    hasChanges,
    syncMeta: {
      isFullReset: false,
      created: {
        users: uDiff.created,
        teams: tmDiff.created,
        projects: pDiff.created,
        columns: cDiff.created,
        versions: vDiff.created,
        tasks: tkDiff.created,
      },
      updated: {
        users: uDiff.updated,
        teams: tmDiff.updated,
        projects: pDiff.updated,
        columns: cDiff.updated,
        versions: vDiff.updated,
        tasks: tkDiff.updated,
      },
      deleted: {
        users: uDiff.deleted,
        teams: tmDiff.deleted,
        projects: pDiff.deleted,
        columns: cDiff.deleted,
        versions: vDiff.deleted,
        tasks: tkDiff.deleted,
      },
      taskPatches: tkDiff.taskPatches,
    },
  };
}

function scheduleDiskSync() {
  // Never overwrite disk database with unhydrated initial state
  if (!hasHydratedFromDisk) return;
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    syncTimeout = null;
    syncAllToDisk();
  }, 500);
}

export async function syncAllToDisk(overridePayload?: {
  users?: User[] | null;
  tasks?: Task[] | null;
  projects?: Project[] | null;
  teams?: Team[] | null;
  columns?: Column[] | null;
  versions?: ProjectVersion[] | null;
}) {
  if (typeof window === 'undefined') return null;
  isSyncInFlight = true;
  try {
    const isFullReset = Boolean(overridePayload);
    const corePayload = {
      users: overridePayload?.users ?? loadFromLocalStorage(STORAGE_KEYS.USERS, null),
      tasks: overridePayload?.tasks ?? loadFromLocalStorage(STORAGE_KEYS.TASKS, null),
      projects: overridePayload?.projects ?? loadFromLocalStorage(STORAGE_KEYS.PROJECTS, null),
      teams: overridePayload?.teams ?? loadFromLocalStorage(STORAGE_KEYS.TEAMS, null),
      columns: overridePayload?.columns ?? loadFromLocalStorage(STORAGE_KEYS.COLUMNS, null),
      versions: overridePayload?.versions ?? loadFromLocalStorage(STORAGE_KEYS.VERSIONS, null),
    };

    // If no data loaded yet, skip saving empty payload
    if (!corePayload.tasks && !corePayload.users) return null;

    const { syncMeta, hasChanges } = buildSyncMeta(corePayload, lastDiskSnapshot, isFullReset);
    if (!hasChanges) {
      return null;
    }

    const requestBody = {
      ...corePayload,
      updatedAt: new Date().toISOString(),
      _syncMeta: syncMeta,
    };

    const res = await fetch('/api/storage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.updatedAt) {
        lastConfirmedDiskTimestamp = data.updatedAt;
      }
      if (data?.snapshot) {
        setLastDiskSnapshot(data.snapshot);
        // If no newer local keystroke was scheduled while POST was in flight, adopt merged snapshot
        // (brings in any concurrent legacy/other-user edits or server-assigned IDs immediately)
        if (!syncTimeout && mergedSnapshotListener) {
          mergedSnapshotListener(data.snapshot);
        }
      }
      return data;
    }
    return null;
  } catch (e) {
    return null;
  } finally {
    isSyncInFlight = false;
  }
}

/**
 * Reset all application data back to default mock state
 */
export function resetApplicationData() {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.LOCAL_COMPUTER_USERNAME) {
        localStorage.removeItem(k);
      }
    });
  } catch (e) {}
}
