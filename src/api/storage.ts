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

// Debounced background sync to local disk storage via Vite API endpoint
let syncTimeout: any = null;
let hasHydratedFromDisk = false;
let lastConfirmedDiskTimestamp = '';
let isSyncInFlight = false;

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
    const payload = {
      users: overridePayload?.users ?? loadFromLocalStorage(STORAGE_KEYS.USERS, null),
      tasks: overridePayload?.tasks ?? loadFromLocalStorage(STORAGE_KEYS.TASKS, null),
      projects: overridePayload?.projects ?? loadFromLocalStorage(STORAGE_KEYS.PROJECTS, null),
      teams: overridePayload?.teams ?? loadFromLocalStorage(STORAGE_KEYS.TEAMS, null),
      columns: overridePayload?.columns ?? loadFromLocalStorage(STORAGE_KEYS.COLUMNS, null),
      versions: overridePayload?.versions ?? loadFromLocalStorage(STORAGE_KEYS.VERSIONS, null),
      updatedAt: new Date().toISOString(),
    };

    // If no data loaded yet, skip saving empty payload
    if (!payload.tasks && !payload.users) return null;

    const res = await fetch('/api/storage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload, null, 2),
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.updatedAt) {
        lastConfirmedDiskTimestamp = data.updatedAt;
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
