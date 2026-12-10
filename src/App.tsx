import { useState, useEffect, useRef, useCallback } from 'react';
import { DirectionProvider, MantineProvider } from '@mantine/core';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  FolderKanban,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Sparkles,
  Paperclip,
} from 'lucide-react';
import { he } from './i18n/he';
import {
  initialTeams,
  initialProjects,
  initialColumns,
  initialTasks,
  users as initialUsers,
  tags,
  initialVersions,
  type Team,
  type Project,
  type Column as ColumnType,
  type Task,
  type User,
  type UserRole,
  type ProjectVersion,
  type Subtask,
  type FileAttachment,
} from './api/mock';
import { useColorMode } from './theme/useColorMode';
import { AppShell } from './components/AppShell';
import { Board } from './features/board/Board';
import { GlobalDashboardView } from './features/charts/GlobalDashboardView';
import { TeamChart } from './features/charts/TeamChart';
import { AdminView } from './features/admin/AdminView';
import { TeamModal } from './components/TeamModal';
import { ProjectModal } from './components/EditProjectModal';
import { NewTaskModal, type NewTaskPayload } from './components/NewTaskModal';
import { VersionManagementModal } from './components/VersionManagementModal';
import { LoginModal } from './components/LoginModal';
import { UserProfileModal } from './components/UserProfileModal';
import { detectLocalComputerUsername, detectLocalComputerName } from './utils/device';
import {
  STORAGE_KEYS,
  loadFromLocalStorage,
  saveToLocalStorage,
  enforceAdminPrivileges,
  isConfiguredAdmin,
  resetApplicationData,
  markDiskHydrated,
  isDiskHydrated,
  hasPendingDiskSync,
  getLastConfirmedDiskTimestamp,
  setLastConfirmedDiskTimestamp,
  setLastDiskSnapshot,
  onMergedSnapshotFromSave,
  syncAllToDisk,
  type DiskSnapshot,
} from './api/storage';
import { Milestone } from 'lucide-react';

type NavMode = 'global' | 'team' | 'project' | 'admin';
type ProjectViewMode = 'board' | 'list' | 'analytics' | 'gantt';

function normalizeTask(t: Task): Task {
  const assignee = t.assignee_id !== undefined ? t.assignee_id : t.assigneeId ?? null;
  const column = t.column_id ?? t.columnId ?? 1;
  const project = t.project_id ?? t.projectId ?? 1;
  const team = t.team_id ?? t.teamId ?? 1;
  const due = t.due_date !== undefined ? t.due_date : t.dueDate ?? null;
  const start = t.start_date !== undefined ? t.start_date : t.startDate ?? null;
  const completed = t.completed_at !== undefined ? t.completed_at : t.completedAt ?? null;
  const targetVer = t.target_version ?? t.targetVersion ?? '';
  const minions = t.minion_ids ?? t.minionIds ?? [];
  const tags = t.tag_ids ?? t.tagIds ?? [];
  const jira = t.jira_key ?? t.jiraKey ?? '';
  return {
    ...t,
    assignee_id: assignee,
    assigneeId: assignee,
    column_id: column,
    columnId: column,
    project_id: project,
    projectId: project,
    team_id: team,
    teamId: team,
    due_date: due,
    dueDate: due,
    start_date: start,
    startDate: start,
    completed_at: completed,
    completedAt: completed,
    target_version: targetVer,
    targetVersion: targetVer,
    minion_ids: minions,
    minionIds: minions,
    tag_ids: tags,
    tagIds: tags,
    jira_key: jira,
    jiraKey: jira,
  };
}

export default function App() {
  const { mode, resolved, setMode } = useColorMode();

  // Primary Entities State (Hydrated from persistent localStorage / disk)
  const [users, setUsers] = useState<User[]>(() => {
    const loaded = loadFromLocalStorage<User[]>(STORAGE_KEYS.USERS, initialUsers);
    return enforceAdminPrivileges(loaded);
  });

  const [teams, setTeams] = useState<Team[]>(() =>
    loadFromLocalStorage<Team[]>(STORAGE_KEYS.TEAMS, initialTeams)
  );

  const [projects, setProjects] = useState<Project[]>(() =>
    loadFromLocalStorage<Project[]>(STORAGE_KEYS.PROJECTS, initialProjects)
  );

  const [columns, setColumns] = useState<ColumnType[]>(() =>
    loadFromLocalStorage<ColumnType[]>(STORAGE_KEYS.COLUMNS, initialColumns)
  );

  const [tasks, setTasks] = useState<Task[]>(() =>
    loadFromLocalStorage<Task[]>(STORAGE_KEYS.TASKS, initialTasks).map(normalizeTask)
  );

  const [versions, setVersions] = useState<ProjectVersion[]>(() =>
    loadFromLocalStorage<ProjectVersion[]>(STORAGE_KEYS.VERSIONS, initialVersions)
  );

  const isApplyingRemoteSyncRef = useRef(false);
  const hasMountedRef = useRef(false);

  // Persistent Auto-Save Effects (skip initial mount & remote sync hydration to prevent ping-pong writes)
  useEffect(() => {
    if (!hasMountedRef.current) return;
    saveToLocalStorage(STORAGE_KEYS.USERS, users, {
      skipDiskSync: isApplyingRemoteSyncRef.current || !isDiskHydrated(),
    });
  }, [users]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    saveToLocalStorage(STORAGE_KEYS.TEAMS, teams, {
      skipDiskSync: isApplyingRemoteSyncRef.current || !isDiskHydrated(),
    });
  }, [teams]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    saveToLocalStorage(STORAGE_KEYS.PROJECTS, projects, {
      skipDiskSync: isApplyingRemoteSyncRef.current || !isDiskHydrated(),
    });
  }, [projects]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    saveToLocalStorage(STORAGE_KEYS.COLUMNS, columns, {
      skipDiskSync: isApplyingRemoteSyncRef.current || !isDiskHydrated(),
    });
  }, [columns]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    saveToLocalStorage(STORAGE_KEYS.TASKS, tasks, {
      skipDiskSync: isApplyingRemoteSyncRef.current || !isDiskHydrated(),
    });
  }, [tasks]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    saveToLocalStorage(STORAGE_KEYS.VERSIONS, versions, {
      skipDiskSync: isApplyingRemoteSyncRef.current || !isDiskHydrated(),
    });
  }, [versions]);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  // Multi-user Live Sync (Checks SQLite storage on server, polls every 5s and on window focus)
  const lastDiskSyncTimestampRef = useRef<string>('');

  const applyAuthoritativeSnapshot = useCallback((diskData: DiskSnapshot) => {
    if (diskData.updatedAt) {
      lastDiskSyncTimestampRef.current = diskData.updatedAt;
      setLastConfirmedDiskTimestamp(diskData.updatedAt);
    }

    const normalizedUsers = Array.isArray(diskData.users)
      ? enforceAdminPrivileges(diskData.users)
      : undefined;
    const normalizedTasks = Array.isArray(diskData.tasks)
      ? diskData.tasks.map(normalizeTask)
      : undefined;

    setLastDiskSnapshot({
      users: normalizedUsers,
      tasks: normalizedTasks,
      projects: diskData.projects,
      teams: diskData.teams,
      columns: diskData.columns,
      versions: diskData.versions,
      updatedAt: diskData.updatedAt,
    });

    isApplyingRemoteSyncRef.current = true;
    if (normalizedUsers) {
      setUsers(normalizedUsers);
      saveToLocalStorage(STORAGE_KEYS.USERS, normalizedUsers, { skipDiskSync: true });
    }
    if (normalizedTasks) {
      setTasks(normalizedTasks);
      saveToLocalStorage(STORAGE_KEYS.TASKS, normalizedTasks, { skipDiskSync: true });
    }
    if (Array.isArray(diskData.projects)) {
      setProjects(diskData.projects);
      saveToLocalStorage(STORAGE_KEYS.PROJECTS, diskData.projects, { skipDiskSync: true });
    }
    if (Array.isArray(diskData.teams)) {
      setTeams(diskData.teams);
      saveToLocalStorage(STORAGE_KEYS.TEAMS, diskData.teams, { skipDiskSync: true });
    }
    if (Array.isArray(diskData.columns)) {
      setColumns(diskData.columns);
      saveToLocalStorage(STORAGE_KEYS.COLUMNS, diskData.columns, { skipDiskSync: true });
    }
    if (Array.isArray(diskData.versions)) {
      setVersions(diskData.versions);
      saveToLocalStorage(STORAGE_KEYS.VERSIONS, diskData.versions, { skipDiskSync: true });
    }
    markDiskHydrated();
    queueMicrotask(() => {
      isApplyingRemoteSyncRef.current = false;
    });
  }, []);

  useEffect(() => {
    onMergedSnapshotFromSave((mergedSnapshot) => {
      applyAuthoritativeSnapshot(mergedSnapshot);
    });
    return () => {
      onMergedSnapshotFromSave(null);
    };
  }, [applyAuthoritativeSnapshot]);

  const syncLatestFromDisk = useCallback(() => {
    // Do not overwrite local unsaved edits while a local sync is queued/in-flight
    if (hasPendingDiskSync()) return;

    fetch('/api/storage')
      .then((res) => (res.ok ? res.json() : null))
      .then((diskData) => {
        // Never mark hydrated on HTTP/network error — prevents overwriting shared DB with local mock data
        if (!diskData) {
          return;
        }
        // Genuine brand-new empty DB file
        if (diskData.empty) {
          setLastDiskSnapshot(null);
          markDiskHydrated();
          return;
        }
        // Re-check after async fetch in case user edited while request was in-flight
        if (hasPendingDiskSync()) {
          return;
        }

        const confirmedTs = getLastConfirmedDiskTimestamp();
        if (
          diskData.updatedAt &&
          (diskData.updatedAt === lastDiskSyncTimestampRef.current ||
            diskData.updatedAt === confirmedTs)
        ) {
          lastDiskSyncTimestampRef.current = diskData.updatedAt;
          markDiskHydrated();
          return;
        }

        applyAuthoritativeSnapshot(diskData);
      })
      .catch(() => {
        // Keep unhydrated until disk can be reached safely; retry on next poll
      });
  }, [applyAuthoritativeSnapshot]);

  useEffect(() => {
    syncLatestFromDisk();

    const handleFocus = () => {
      syncLatestFromDisk();
    };
    window.addEventListener('focus', handleFocus);

    const intervalId = setInterval(() => {
      syncLatestFromDisk();
    }, 5000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(intervalId);
    };
  }, [syncLatestFromDisk]);

  // Navigation State with persistence
  const [activeNav, setActiveNav] = useState<NavMode>(() =>
    loadFromLocalStorage<NavMode>(STORAGE_KEYS.ACTIVE_NAV, 'project')
  );
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(() =>
    loadFromLocalStorage<number | null>(STORAGE_KEYS.SELECTED_TEAM_ID, 1)
  );
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(() =>
    loadFromLocalStorage<number | null>(STORAGE_KEYS.SELECTED_PROJECT_ID, 1)
  );
  const [activeProjectView, setActiveProjectView] = useState<ProjectViewMode>(() =>
    loadFromLocalStorage<ProjectViewMode>(STORAGE_KEYS.ACTIVE_PROJECT_VIEW, 'board')
  );

  useEffect(() => {
    saveToLocalStorage(STORAGE_KEYS.ACTIVE_NAV, activeNav, { skipDiskSync: true });
  }, [activeNav]);

  useEffect(() => {
    saveToLocalStorage(STORAGE_KEYS.SELECTED_TEAM_ID, selectedTeamId, { skipDiskSync: true });
  }, [selectedTeamId]);

  useEffect(() => {
    saveToLocalStorage(STORAGE_KEYS.SELECTED_PROJECT_ID, selectedProjectId, { skipDiskSync: true });
  }, [selectedProjectId]);

  useEffect(() => {
    saveToLocalStorage(STORAGE_KEYS.ACTIVE_PROJECT_VIEW, activeProjectView, { skipDiskSync: true });
  }, [activeProjectView]);

  // Ensure selected team and project exist in current state
  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  useEffect(() => {
    if (teams.length > 0 && !teams.some((t) => t.id === selectedTeamId)) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  // Filters State
  const [filterMineOnly, setFilterMineOnly] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // User Session & Computer Username Identification State
  const [currentUserId, setCurrentUserId] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
      if (saved) {
        const id = Number(saved);
        if (!isNaN(id) && id > 0) return id;
      }
      const osUser = detectLocalComputerUsername().trim().toLowerCase();
      const currentLoadedUsers = loadFromLocalStorage<User[]>(STORAGE_KEYS.USERS, initialUsers);
      const matched = currentLoadedUsers.find((u) => {
        const comp = (u.computer_username || u.computerUsername || u.computer_name || u.username || '')
          .trim()
          .toLowerCase();
        return comp === osUser;
      });
      if (matched) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, String(matched.id));
        return matched.id;
      }
    } catch (e) {}
    return initialUsers[0]?.id || 7;
  });

  // Ensure current user is valid; match by OS user or fall back to non-admin user
  useEffect(() => {
    if (users.length > 0 && !users.some((u) => u.id === currentUserId)) {
      const osUser = detectLocalComputerUsername().trim().toLowerCase();
      const matched = users.find((u) => {
        const comp = (u.computer_username || u.computerUsername || u.computer_name || u.username || '')
          .trim()
          .toLowerCase();
        return comp === osUser;
      });
      const fallbackUser = matched || users.find((u) => u.role !== 'ADMIN') || users[0];
      if (fallbackUser) {
        setCurrentUserId(fallbackUser.id);
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, String(fallbackUser.id));
      }
    }
  }, [users, currentUserId]);

  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
      if (saved) return false;
      const osUser = detectLocalComputerUsername().trim().toLowerCase();
      const currentLoadedUsers = loadFromLocalStorage<User[]>(STORAGE_KEYS.USERS, initialUsers);
      const matched = currentLoadedUsers.find((u) => {
        const comp = (u.computer_username || u.computerUsername || u.computer_name || u.username || '')
          .trim()
          .toLowerCase();
        return comp === osUser;
      });
      if (matched) return false;
    } catch (e) {}
    return true; // First-time connection if computer username is unrecognized
  });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [previewUserId, setPreviewUserId] = useState<number | null>(null);

  // Modals State
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamToEdit, setTeamToEdit] = useState<Team | null>(null);

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);
  const [defaultTeamIdForProject, setDefaultTeamIdForProject] = useState<number>(1);

  // Current entity lookups
  const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
  const currentTeam = teams.find((t) => t.id === selectedTeamId) || teams[0];
  const loggedInUser = users.find((u) => u.id === currentUserId) || users[0];
  const isEnvAdmin = Boolean(
    loggedInUser &&
      (isConfiguredAdmin(loggedInUser.computer_username) ||
        isConfiguredAdmin(loggedInUser.computerUsername) ||
        isConfiguredAdmin(loggedInUser.computer_name) ||
        isConfiguredAdmin(loggedInUser.computerName) ||
        isConfiguredAdmin(loggedInUser.username))
  );
  const currentUser =
    (isEnvAdmin && previewUserId !== null ? users.find((u) => u.id === previewUserId) : null) ||
    loggedInUser;
  const effectiveUserId = currentUser?.id ?? currentUserId;

  // Protect Admin route: strictly redirect non-admin users away from admin panel
  useEffect(() => {
    if (activeNav === 'admin' && currentUser?.role !== 'ADMIN') {
      setActiveNav('project');
    }
  }, [activeNav, currentUser?.role]);

  // -------------------------------------------------------------
  // Navigation Actions
  // -------------------------------------------------------------
  const handleSelectGlobal = () => {
    setActiveNav('global');
  };

  const handleSelectAdmin = () => {
    if (currentUser?.role === 'ADMIN') {
      setActiveNav('admin');
    }
  };

  const handleSelectTeam = (teamId: number) => {
    setSelectedTeamId(teamId);
    setActiveNav('team');
  };

  const handleSelectProject = (projectId: number) => {
    const proj = projects.find((p) => p.id === projectId);
    if (proj) {
      setSelectedProjectId(projectId);
      setSelectedTeamId(proj.team_id || proj.teamId);
      setActiveNav('project');
    }
  };

  // -------------------------------------------------------------
  // Admin & User Management Actions
  // -------------------------------------------------------------
  const handlePreviewUser = (user: User) => {
    if (!isEnvAdmin) return;
    setPreviewUserId(user.id === loggedInUser?.id ? null : user.id);
  };

  const handleRegisterUser = (regData: {
    computer_username?: string;
    computer_name?: string;
    display_name: string;
  }) => {
    const nextId = Math.max(0, ...users.map((u) => u.id)) + 1;
    const cleanComp = (regData.computer_username || regData.computer_name || `user_${nextId}`).trim();
    const cleanName = regData.display_name.trim();
    const generatedUsername = cleanName.toLowerCase().replace(/\s+/g, '_') || `user_${nextId}`;

    const isEnvAdmin =
      isConfiguredAdmin(cleanComp) ||
      isConfiguredAdmin(cleanName) ||
      isConfiguredAdmin(generatedUsername);

    const userRole: UserRole = isEnvAdmin ? 'ADMIN' : 'USER';
    const roleLabels: Record<UserRole, string> = {
      ADMIN: 'מנהל מערכת',
      TEAM_LEAD: 'ראש צוות',
      USER: 'חבר צוות',
    };

    const newUser: User = {
      id: nextId,
      username: generatedUsername,
      display_name: cleanName,
      name: cleanName,
      computer_username: cleanComp,
      computerUsername: cleanComp,
      computer_name: cleanComp,
      computerName: cleanComp,
      role: userRole,
      roleLabel: roleLabels[userRole],
      created_at: new Date().toISOString().slice(0, 10),
      version: 1,
      is_active: true,
      isActive: true,
    };

    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(nextId);
    try {
      localStorage.setItem('jira_current_user_id', String(nextId));
      localStorage.setItem('jira_local_computer_username', cleanComp);
    } catch (e) {}
    setIsLoginModalOpen(false);
  };

  const handleUpdateUserDetails = (
    userId: number,
    data: {
      name: string;
      display_name: string;
      computer_username?: string;
      computer_name?: string;
      role?: UserRole;
    }
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const roleLabels: Record<UserRole, string> = {
            ADMIN: 'מנהל מערכת',
            TEAM_LEAD: 'ראש צוות',
            USER: 'חבר צוות',
          };
          const updatedRole = data.role || u.role;
          const updatedComp = data.computer_username || data.computer_name || u.computer_username || u.computerUsername || u.computer_name || u.username;
          return {
            ...u,
            name: data.name || data.display_name || u.name,
            display_name: data.display_name || data.name || u.display_name,
            computer_username: updatedComp,
            computerUsername: updatedComp,
            computer_name: updatedComp,
            computerName: updatedComp,
            role: updatedRole,
            roleLabel: roleLabels[updatedRole] || u.roleLabel,
            version: (u.version || 1) + 1,
          };
        }
        return u;
      })
    );
  };

  const handleUpdateUserRole = (userId: number, role: UserRole) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const roleLabels: Record<UserRole, string> = {
            ADMIN: 'מנהל מערכת',
            TEAM_LEAD: 'ראש צוות',
            USER: 'חבר צוות',
          };
          return { ...u, role, roleLabel: roleLabels[role], version: (u.version || 1) + 1 };
        }
        return u;
      })
    );
  };

  const handleAddUser = (userData: {
    username: string;
    display_name: string;
    computer_username?: string;
    computer_name?: string;
    email?: string;
    role: UserRole;
  }) => {
    const nextId = Math.max(0, ...users.map((u) => u.id)) + 1;
    const roleLabels: Record<UserRole, string> = {
      ADMIN: 'מנהל מערכת',
      TEAM_LEAD: 'ראש צוות',
      USER: 'חבר צוות',
    };
    const compName = (userData.computer_username || userData.computer_name || userData.username).trim();
    const newUser: User = {
      id: nextId,
      username: userData.username,
      display_name: userData.display_name,
      name: userData.display_name,
      computer_username: compName,
      computerUsername: compName,
      computer_name: compName,
      computerName: compName,
      email: userData.email,
      role: userData.role,
      roleLabel: roleLabels[userData.role],
      created_at: new Date().toISOString().slice(0, 10),
      version: 1,
      is_active: true,
      isActive: true,
    };
    setUsers((prev) => [...prev, newUser]);
  };

  const handleUpdateTeamMembers = (teamId: number, memberIds: number[]) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, member_user_ids: memberIds } : t))
    );
  };

  const handleTransferUserTeam = (userId: number, newTeamId: number | null) => {
    setTeams((prev) =>
      prev.map((t) => {
        const withoutUser = t.member_user_ids.filter((id) => id !== userId);
        const isOldTeam = t.member_user_ids.includes(userId) && t.id !== newTeamId;
        const nextLead = isOldTeam && t.lead_user_id === userId ? undefined : t.lead_user_id;

        if (newTeamId !== null && t.id === newTeamId) {
          return {
            ...t,
            member_user_ids: withoutUser.includes(userId) ? withoutUser : [...withoutUser, userId],
          };
        }
        return {
          ...t,
          lead_user_id: nextLead,
          member_user_ids: withoutUser,
        };
      })
    );
    // Crucial requirement: We deliberately DO NOT modify tasks!
    // All existing tasks of this user remain safely in their original projects and teams.
    // The user can now be assigned new tasks in the new team.
  };

  const handleUpdateTeamLead = (teamId: number, leadUserId: number) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, lead_user_id: leadUserId } : t))
    );
  };

  const handleToggleUserActive = (userId: number) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const newStatus = u.is_active === false ? true : false;
          return { ...u, is_active: newStatus, isActive: newStatus, version: (u.version || 1) + 1 };
        }
        return u;
      })
    );
  };

  const handleResetData = async () => {
    resetApplicationData();
    const defaultUsers = enforceAdminPrivileges(initialUsers);
    const defaultTasks = initialTasks.map(normalizeTask);
    setUsers(defaultUsers);
    setTasks(defaultTasks);
    setProjects(initialProjects);
    setTeams(initialTeams);
    setColumns(initialColumns);
    setVersions(initialVersions);
    await syncAllToDisk({
      users: defaultUsers,
      tasks: defaultTasks,
      projects: initialProjects,
      teams: initialTeams,
      columns: initialColumns,
      versions: initialVersions,
    });
    window.location.reload();
  };

  // -------------------------------------------------------------
  // Teams CRUD
  // -------------------------------------------------------------
  const handleOpenNewTeamModal = () => {
    setTeamToEdit(null);
    setIsTeamModalOpen(true);
  };

  const handleOpenEditTeamModal = (team: Team) => {
    setTeamToEdit(team);
    setIsTeamModalOpen(true);
  };

  const handleSaveTeam = (teamData: { name: string; description: string; color: string }) => {
    if (teamToEdit) {
      setTeams((prev) =>
        prev.map((t) => (t.id === teamToEdit.id ? { ...t, ...teamData } : t))
      );
    } else {
      const nextId = Math.max(0, ...teams.map((t) => t.id)) + 1;
      const newTeam: Team = {
        id: nextId,
        member_user_ids: [1],
        lead_user_id: 1,
        ...teamData,
        created_at: new Date().toISOString().slice(0, 10),
      };
      setTeams((prev) => [...prev, newTeam]);
      setSelectedTeamId(nextId);
      setActiveNav('team');
    }
  };

  const handleDeleteTeam = (teamId: number) => {
    const remainingTeams = teams.filter((t) => t.id !== teamId);
    const fallbackTeamId = remainingTeams[0]?.id ?? 0;
    setTeams(remainingTeams);
    // Reassign projects of deleted team so they are not orphaned from the sidebar
    if (fallbackTeamId > 0) {
      setProjects((prev) =>
        prev.map((p) =>
          (p.team_id || p.teamId) === teamId
            ? { ...p, team_id: fallbackTeamId, teamId: fallbackTeamId }
            : p
        )
      );
      setTasks((prev) =>
        prev.map((t) =>
          (t.team_id || t.teamId) === teamId
            ? { ...t, team_id: fallbackTeamId, teamId: fallbackTeamId }
            : t
        )
      );
    }
    if (selectedTeamId === teamId) {
      if (remainingTeams.length > 0) {
        setSelectedTeamId(remainingTeams[0].id);
      } else {
        setActiveNav('global');
      }
    }
  };

  // -------------------------------------------------------------
  // Projects CRUD
  // -------------------------------------------------------------
  const handleOpenNewProjectModal = (teamId?: number) => {
    setProjectToEdit(null);
    setDefaultTeamIdForProject(teamId || selectedTeamId || teams[0]?.id || 1);
    setIsProjectModalOpen(true);
  };

  const handleOpenEditProjectModal = (proj: Project) => {
    setProjectToEdit(proj);
    setDefaultTeamIdForProject(proj.team_id || proj.teamId);
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = (projectData: {
    name: string;
    key: string;
    description: string;
    color: string;
    teamId: number;
    attachments?: FileAttachment[];
  }) => {
    if (projectToEdit) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectToEdit.id
            ? {
                ...p,
                ...projectData,
                attachments: projectData.attachments || p.attachments || [],
                team_id: projectData.teamId,
                teamId: projectData.teamId,
                updated_at: new Date().toISOString().slice(0, 10),
              }
            : p
        )
      );
    } else {
      const nextId = Math.max(0, ...projects.map((p) => p.id)) + 1;
      const today = new Date().toISOString().slice(0, 10);
      const newProj: Project = {
        id: nextId,
        team_id: projectData.teamId,
        teamId: projectData.teamId,
        name: projectData.name,
        key: projectData.key,
        description: projectData.description,
        color: projectData.color,
        attachments: projectData.attachments || [],
        created_by: 1,
        created_at: today,
        updated_at: today,
        is_archived: 0,
        sort_order: projects.length + 1,
        version: 1,
      };
      setProjects((prev) => [...prev, newProj]);

      // Default columns for the new project (6 canonical stages)
      const defaultCols: ColumnType[] = [
        { id: nextId * 100 + 1, project_id: nextId, projectId: nextId, name: 'לביצוע', color: '#64748B', sort_order: 1, version: 1 },
        { id: nextId * 100 + 2, project_id: nextId, projectId: nextId, name: 'בדיקות קוואס', color: '#3B82F6', sort_order: 2, version: 1 },
        { id: nextId * 100 + 3, project_id: nextId, projectId: nextId, name: 'בדיקות שילובים', color: '#8B5CF6', sort_order: 3, version: 1 },
        { id: nextId * 100 + 4, project_id: nextId, projectId: nextId, name: 'הושלם', color: '#10B981', sort_order: 4, version: 1 },
        { id: nextId * 100 + 5, project_id: nextId, projectId: nextId, name: 'תקלה', color: '#EF4444', sort_order: 5, version: 1 },
        { id: nextId * 100 + 6, project_id: nextId, projectId: nextId, name: 'בוטל', color: '#94A3B8', sort_order: 6, version: 1 },
      ];
      setColumns((prev) => [...prev, ...defaultCols]);

      setSelectedProjectId(nextId);
      setSelectedTeamId(projectData.teamId);
      setActiveNav('project');
    }
  };

  const handleDeleteProject = (projectId: number) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setColumns((prev) => prev.filter((c) => (c.project_id || c.projectId) !== projectId));
    setTasks((prev) => prev.filter((t) => (t.project_id || t.projectId) !== projectId));

    if (selectedProjectId === projectId) {
      const remaining = projects.filter((p) => p.id !== projectId);
      if (remaining.length > 0) {
        setSelectedProjectId(remaining[0].id);
      } else {
        setActiveNav('global');
      }
    }
  };

  // -------------------------------------------------------------
  // Columns CRUD (Dynamic per project)
  // -------------------------------------------------------------
  const handleAddColumn = (name: string, color?: string) => {
    if (!currentProject) return;
    const nextId = Math.max(0, ...columns.map((c) => c.id)) + 1;
    const colors = ['#6366F1', '#EC4899', '#06B6D4', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'];
    const colColor = color || colors[columns.length % colors.length];

    const newCol: ColumnType = {
      id: nextId,
      project_id: currentProject.id,
      projectId: currentProject.id,
      name,
      color: colColor,
      sort_order: columns.filter((c) => (c.project_id || c.projectId) === currentProject.id).length + 1,
      version: 1,
    };
    setColumns((prev) => [...prev, newCol]);
  };

  const handleEditColumn = (columnId: number, name: string, color: string) => {
    setColumns((prev) =>
      prev.map((c) => (c.id === columnId ? { ...c, name, color, version: c.version + 1 } : c))
    );
  };

  const handleDeleteColumn = (columnId: number) => {
    const targetCol = columns.find((c) => c.id === columnId);
    const projId = targetCol ? (targetCol.project_id || targetCol.projectId) : null;
    const remainingCols = columns.filter((c) => c.id !== columnId);
    const fallbackCol = projId
      ? remainingCols
          .filter((c) => (c.project_id || c.projectId) === projId)
          .sort((a, b) => a.sort_order - b.sort_order)[0]
      : undefined;

    setColumns(remainingCols);
    if (fallbackCol) {
      setTasks((prev) =>
        prev.map((t) =>
          (t.column_id || t.columnId) === columnId
            ? { ...t, column_id: fallbackCol.id, columnId: fallbackCol.id, status: fallbackCol.name }
            : t
        )
      );
    }
  };

  // -------------------------------------------------------------
  // Tasks CRUD
  // -------------------------------------------------------------
  const applyTaskUpdate = (t: Task, patch: Partial<Task>): Task => {
    // Strip manual edits to creation date and actual completion date (these are strictly automatic)
    const {
      created_at: _cAt,
      createdAt: _cAt2,
      completed_at: _compAt,
      completedAt: _compAt2,
      ...cleanPatch
    } = patch as any;

    let completedPatch: Partial<Task> = {};
    const targetColId = patch.column_id !== undefined ? patch.column_id : patch.columnId;
    const currentColId = t.column_id || t.columnId || 1;

    const targetCol = targetColId !== undefined ? columns.find((c) => c.id === targetColId) : undefined;
    const isTargetDoneCol =
      targetCol?.name.includes('הושלם') ||
      targetCol?.name.toLowerCase().includes('done') ||
      (targetColId !== undefined && (targetColId % 100 === 4 || targetColId === 4));

    if (targetColId !== undefined) {
      if (isTargetDoneCol && !t.completed_at) {
        const todayStr = new Date().toISOString().slice(0, 10);
        completedPatch = { completed_at: todayStr, completedAt: todayStr };
      } else if (!isTargetDoneCol && targetColId !== currentColId) {
        // When leaving "הושלם", clear actual completion date automatically
        completedPatch = { completed_at: null, completedAt: null };
      }
    }

    // Subtask environment transition logic:
    let subtasksPatch: Partial<Task> = {};
    if (targetColId !== undefined && targetColId !== currentColId && !patch.subtasks && t.subtasks && t.subtasks.length > 0) {
      const updatedSubtasks: Subtask[] = t.subtasks.map((s) => {
        const colMap: Record<number, boolean> = { ...(s.doneByColumn || {}) };
        colMap[currentColId] = s.done;

        const hasTargetState = Object.prototype.hasOwnProperty.call(colMap, targetColId);
        const targetDone = hasTargetState ? !!colMap[targetColId] : s.done;

        colMap[targetColId] = targetDone;

        return {
          ...s,
          done: targetDone,
          doneByColumn: colMap,
        };
      });

      const fromCol = columns.find((c) => c.id === currentColId)?.name || `עמודה ${currentColId}`;
      const toCol = targetCol?.name || `עמודה ${targetColId}`;
      const nowIso = new Date().toISOString();
      const transitionMsg = isTargetDoneCol
        ? `הועברה ל-"${toCol}" (משימה הושלמה, תת-המשימות נשמרו ללא איפוס)`
        : `הועברה מ-"${fromCol}" ל-"${toCol}"`;
      const histItem = {
        id: Date.now(),
        text: transitionMsg,
        created_at: nowIso,
        user_id: currentUser?.id,
        user_display_name: currentUser?.name,
      };

      subtasksPatch = {
        subtasks: updatedSubtasks,
        history: [...(t.history || []), histItem as any],
      };
    } else if (patch.subtasks) {
      const activeColId = targetColId !== undefined ? targetColId : currentColId;
      const syncedSubtasks: Subtask[] = patch.subtasks.map((s) => {
        const colMap: Record<number, boolean> = { ...(s.doneByColumn || {}) };
        colMap[activeColId] = s.done;
        return {
          ...s,
          doneByColumn: colMap,
        };
      });
      subtasksPatch = { subtasks: syncedSubtasks };
    }

    // Keep camelCase and snake_case task fields synchronized
    const normalizedPatch: Record<string, any> = { ...cleanPatch };
    const pairedFields: [string, string][] = [
      ['assigneeId', 'assignee_id'],
      ['columnId', 'column_id'],
      ['dueDate', 'due_date'],
      ['startDate', 'start_date'],
      ['targetVersion', 'target_version'],
      ['minionIds', 'minion_ids'],
      ['tagIds', 'tag_ids'],
      ['jiraKey', 'jira_key'],
    ];
    for (const [camel, snake] of pairedFields) {
      if (normalizedPatch[camel] !== undefined && normalizedPatch[snake] === undefined) {
        normalizedPatch[snake] = normalizedPatch[camel];
      } else if (normalizedPatch[snake] !== undefined && normalizedPatch[camel] === undefined) {
        normalizedPatch[camel] = normalizedPatch[snake];
      }
    }

    // Keep status name synced when moving between columns
    if (targetColId !== undefined && targetCol && !normalizedPatch.status) {
      normalizedPatch.status = targetCol.name;
    }

    return { ...t, ...normalizedPatch, ...completedPatch, ...subtasksPatch, version: t.version + 1 };
  };

  const handleUpdateTask = (id: number, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? applyTaskUpdate(t, patch) : t)));
  };

  const handleMoveTask = (taskId: number, targetColumnId: number, overTaskId?: number) => {
    if (overTaskId !== undefined && taskId === overTaskId) return;
    setTasks((prev) => {
      const movingTask = prev.find((t) => t.id === taskId);
      if (!movingTask) return prev;

      const currentColId = movingTask.column_id || movingTask.columnId;
      const movingProjId = movingTask.project_id || movingTask.projectId;

      const updatedMoving =
        currentColId !== targetColumnId
          ? applyTaskUpdate(movingTask, { column_id: targetColumnId, columnId: targetColumnId })
          : { ...movingTask, version: movingTask.version + 1 };

      // Recompute sort_order within target column of the same project
      const colSiblings = prev
        .filter(
          (t) =>
            t.id !== taskId &&
            (t.project_id || t.projectId) === movingProjId &&
            (t.column_id || t.columnId) === targetColumnId
        )
        .sort((a, b) => (a.sort_order ?? a.id) - (b.sort_order ?? b.id));

      let insertIdx = colSiblings.length;
      if (overTaskId !== undefined) {
        const idx = colSiblings.findIndex((t) => t.id === overTaskId);
        if (idx !== -1) insertIdx = idx;
      }

      const reordered = [...colSiblings];
      reordered.splice(insertIdx, 0, updatedMoving);
      const orderById = new Map<number, number>();
      reordered.forEach((t, idx) => orderById.set(t.id, idx + 1));

      return prev.map((t) => {
        if (t.id === taskId) {
          return { ...updatedMoving, sort_order: orderById.get(taskId) ?? updatedMoving.sort_order };
        }
        const nextOrder = orderById.get(t.id);
        if (nextOrder !== undefined && nextOrder !== t.sort_order) {
          return { ...t, sort_order: nextOrder };
        }
        return t;
      });
    });
  };

  const handleDeleteTask = (id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // -------------------------------------------------------------
  // Version Management Actions
  // -------------------------------------------------------------
  const handleSaveVersion = (versionData: {
    id?: number;
    name: string;
    release_date?: string | null;
    description?: string;
    status?: 'planned' | 'in_progress' | 'released' | 'archived';
  }) => {
    if (versionData.id) {
      const oldVer = versions.find((v) => v.id === versionData.id);
      const oldName = oldVer?.name?.trim();
      const newName = versionData.name.trim();
      setVersions((prev) =>
        prev.map((v) =>
          v.id === versionData.id
            ? { ...v, ...versionData, releaseDate: versionData.release_date }
            : v
        )
      );
      if (oldName && newName && oldName !== newName) {
        setTasks((prev) =>
          prev.map((t) =>
            (t.target_version || t.targetVersion)?.trim() === oldName
              ? { ...t, target_version: newName, targetVersion: newName }
              : t
          )
        );
      }
    } else {
      const nextId = Math.max(0, ...versions.map((v) => v.id)) + 1;
      const newVer: ProjectVersion = {
        id: nextId,
        name: versionData.name,
        release_date: versionData.release_date || null,
        releaseDate: versionData.release_date || null,
        description: versionData.description || '',
        status: versionData.status || 'in_progress',
        created_at: new Date().toISOString().slice(0, 10),
      };
      setVersions((prev) => [...prev, newVer]);
    }
  };

  const handleQuickCreateVersion = (name: string, releaseDate?: string): ProjectVersion => {
    const existing = versions.find((v) => v.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    const nextId = Math.max(0, ...versions.map((v) => v.id)) + 1;
    const newVer: ProjectVersion = {
      id: nextId,
      name,
      release_date: releaseDate || null,
      releaseDate: releaseDate || null,
      description: '',
      status: 'in_progress',
      created_at: new Date().toISOString().slice(0, 10),
    };
    setVersions((prev) => [...prev, newVer]);
    return newVer;
  };

  const handleDeleteVersion = (versionId: number) => {
    setVersions((prev) => prev.filter((v) => v.id !== versionId));
  };

  const handleAddTask = (columnId: number, title: string, extra?: Partial<Task>) => {
    if (!currentProject) return;
    const nextId = Math.max(0, ...tasks.map((t) => t.id)) + 1;
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const creatorId = currentUser?.id || 1;
    const creatorName = currentUser?.name || 'משתמש מערכת';

    const newTask: Task = {
      id: nextId,
      project_id: currentProject.id,
      projectId: currentProject.id,
      team_id: currentProject.team_id || currentProject.teamId,
      teamId: currentProject.team_id || currentProject.teamId,
      column_id: columnId,
      columnId,
      title,
      description: extra?.description || '',
      priority: extra?.priority || 'MEDIUM',
      assignee_id: extra?.assignee_id !== undefined ? extra.assignee_id : (extra?.assigneeId !== undefined ? extra.assigneeId : 1),
      assigneeId: extra?.assigneeId !== undefined ? extra.assigneeId : 1,
      start_date: extra?.start_date || extra?.startDate || today,
      startDate: extra?.startDate || extra?.start_date || today,
      due_date: extra?.due_date || extra?.dueDate || null,
      dueDate: extra?.dueDate || extra?.due_date || null,
      jira_key: extra?.jira_key || extra?.jiraKey || `${currentProject.key}-${nextId}`,
      jiraKey: extra?.jiraKey || extra?.jira_key || `${currentProject.key}-${nextId}`,
      target_version: extra?.target_version || extra?.targetVersion || 'v2.1.0',
      targetVersion: extra?.targetVersion || extra?.target_version || 'v2.1.0',
      created_by: creatorId,
      sort_order: tasks.length + 1,
      is_archived: 0,
      version: 1,
      created_at: nowIso,
      updated_at: nowIso,
      tag_ids: extra?.tag_ids || extra?.tagIds || [],
      tagIds: extra?.tagIds || extra?.tag_ids || [],
      subtasks: [],
      comments: [],
      history: [
        {
          id: Date.now(),
          text: `נוצרה משימה חדשה על ידי ${creatorName}`,
          created_at: nowIso,
          user_id: creatorId,
          user_display_name: creatorName,
        } as any,
      ],
    };
    setTasks((prev) => [...prev, newTask]);
  };

  const handleModalCreateTask = (data: NewTaskPayload) => {
    const nextId = Math.max(0, ...tasks.map((t) => t.id)) + 1;
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const creatorId = currentUser?.id || 1;
    const creatorName = currentUser?.name || 'משתמש מערכת';
    const targetProjId = data.projectId || data.project_id || currentProject?.id || projects[0]?.id || 1;
    const targetProj = projects.find((p) => p.id === targetProjId) || currentProject || projects[0];

    const newTask: Task = {
      id: nextId,
      title: data.title,
      description: data.description,
      priority: data.priority,
      created_by: creatorId,
      sort_order: tasks.length + 1,
      is_archived: 0,
      version: 1,
      created_at: nowIso,
      updated_at: nowIso,
      subtasks: data.subtasks || [],
      tag_ids: data.tagIds || data.tag_ids || [],
      tagIds: data.tagIds || data.tag_ids || [],
      column_id: data.columnId || data.column_id || 1,
      columnId: data.columnId || data.column_id || 1,
      project_id: targetProjId,
      projectId: targetProjId,
      team_id: data.teamId || data.team_id || (targetProj?.team_id || targetProj?.teamId || 1),
      teamId: data.teamId || data.team_id || (targetProj?.team_id || targetProj?.teamId || 1),
      assignee_id: data.assigneeId || data.assignee_id || null,
      assigneeId: data.assigneeId || data.assignee_id || null,
      minion_ids: data.minionIds || data.minion_ids || [],
      minionIds: data.minionIds || data.minion_ids || [],
      start_date: data.startDate || data.start_date || today,
      startDate: data.startDate || data.start_date || today,
      due_date: data.dueDate || data.due_date || null,
      dueDate: data.dueDate || data.due_date || null,
      jira_key: data.jiraKey || data.jira_key || `${targetProj?.key || 'TASK'}-${nextId}`,
      jiraKey: data.jiraKey || data.jira_key || `${targetProj?.key || 'TASK'}-${nextId}`,
      target_version: data.targetVersion || data.target_version || 'v2.1.0',
      targetVersion: data.targetVersion || data.target_version || 'v2.1.0',
      comments: [],
      history: [
        {
          id: Date.now(),
          text: `נוצרה משימה חדשה על ידי ${creatorName}`,
          created_at: nowIso,
          user_id: creatorId,
          user_display_name: creatorName,
        } as any,
      ],
    };
    setTasks((prev) => [...prev, newTask]);
    setIsNewTaskModalOpen(false);
  };

  const VIEW_TABS: { id: ProjectViewMode; label: string; icon: any }[] = [
    { id: 'board', label: he.views.board, icon: LayoutGrid },
    { id: 'list', label: he.views.list, icon: List },
    { id: 'gantt', label: 'תרשים גאנט', icon: Calendar },
    { id: 'analytics', label: 'תרשים פרויקט', icon: BarChart3 },
  ];

  return (
    <DirectionProvider initialDirection="rtl">
      <MantineProvider
        forceColorScheme={resolved}
        theme={{
          fontFamily: 'var(--font)',
          defaultRadius: 'md',
        }}
      >
        <AppShell
          mode={mode}
          setMode={setMode}
          currentUser={currentUser}
          onOpenProfile={() => setIsProfileModalOpen(true)}
          teams={teams}
          projects={projects}
          activeNav={activeNav}
          selectedTeamId={selectedTeamId}
          selectedProjectId={selectedProjectId}
          onSelectGlobal={handleSelectGlobal}
          onSelectAdmin={handleSelectAdmin}
          onSelectTeam={handleSelectTeam}
          onSelectProject={handleSelectProject}
          onNewTaskClick={() => setIsNewTaskModalOpen(true)}
          onNewTeamClick={handleOpenNewTeamModal}
          onNewProjectClick={handleOpenNewProjectModal}
          onEditTeamClick={handleOpenEditTeamModal}
          onEditProjectClick={handleOpenEditProjectModal}
          filterMineOnly={filterMineOnly}
          onToggleMineOnly={() => setFilterMineOnly((prev) => !prev)}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
        >
          {/* Switched User / Preview Mode Banner (Only visible when an .env-configured Admin is actively previewing another user) */}
          {isEnvAdmin && previewUserId !== null && currentUser && loggedInUser && currentUser.id !== loggedInUser.id && (
            <div
              style={{
                background: 'linear-gradient(90deg, #d97706, #b45309)',
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '8px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.88rem',
                fontWeight: 500,
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '1.2rem' }}>👁️</span>
                <span>
                  אתה צופה כעת במערכת כמשתמש: <strong>{currentUser.name}</strong> ({currentUser.roleLabel || currentUser.role})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewUserId(null)}
                style={{
                  background: '#ffffff',
                  color: '#92400e',
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 14px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }}
              >
                חזור לחשבון שלי ({loggedInUser.name} - מנהל מערכת) ←
              </button>
            </div>
          )}

          {/* Main Area View Routing */}

          {/* 1. GLOBAL MULTI-VIEW (Chart, Board, List, Gantt) */}
          {activeNav === 'global' && (
            <GlobalDashboardView
              teams={teams}
              projects={projects}
              tasks={tasks}
              columns={columns}
              users={users}
              versions={versions}
              currentUserId={effectiveUserId}
              mineOnly={filterMineOnly}
              onToggleMineOnly={() => setFilterMineOnly((prev) => !prev)}
              onCreateVersion={handleQuickCreateVersion}
              onOpenVersionManager={() => setIsVersionModalOpen(true)}
              onSelectTeam={handleSelectTeam}
              onSelectProject={handleSelectProject}
              onUpdateTask={handleUpdateTask}
              onMoveTask={handleMoveTask}
              onDeleteTask={handleDeleteTask}
              onAddTask={handleAddTask}
            />
          )}

          {/* 2. ADMIN VIEW (Permissions & System Roles) - strictly limited to ADMIN users */}
          {activeNav === 'admin' && currentUser?.role === 'ADMIN' && (
            <AdminView
              users={users}
              teams={teams}
              versions={versions}
              tasks={tasks}
              onSaveVersion={handleSaveVersion}
              onDeleteVersion={handleDeleteVersion}
              onUpdateUserRole={handleUpdateUserRole}
              onAddUser={handleAddUser}
              onUpdateTeamMembers={handleUpdateTeamMembers}
              onUpdateTeamLead={handleUpdateTeamLead}
              onToggleUserActive={handleToggleUserActive}
              onTransferUserTeam={handleTransferUserTeam}
              onUpdateUserDetails={handleUpdateUserDetails}
              onResetData={handleResetData}
            />
          )}

          {/* 3. TEAM CHART VIEW */}
          {activeNav === 'team' && currentTeam && (
            <TeamChart
              team={currentTeam}
              projects={projects}
              tasks={tasks}
              columns={columns}
              users={users}
              versions={versions}
              currentUserId={effectiveUserId}
              mineOnly={filterMineOnly}
              onCreateVersion={handleQuickCreateVersion}
              onOpenVersionManager={() => setIsVersionModalOpen(true)}
              onSelectProject={handleSelectProject}
              onEditTeam={handleOpenEditTeamModal}
              onAddProject={handleOpenNewProjectModal}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {/* 4. PROJECT VIEW (Kanban / List / Project Chart) */}
          {activeNav === 'project' && currentProject && (
            <>
              {/* Project Page Header */}
              <div className="page-header-container">
                <div className="page-title-row">
                  <div className="project-badge-title">
                    <span
                      className="project-dot-halo"
                      style={{ backgroundColor: currentProject.color }}
                    />
                    <div>
                      <h1 className="project-heading">
                        {currentProject.name}
                        <span className="project-code-tag">{currentProject.key}</span>
                        {(currentUser?.role === 'ADMIN' || currentUser?.role === 'TEAM_LEAD') && (
                          <button
                            type="button"
                            className="btn-edit-proj-inline"
                            onClick={() => handleOpenEditProjectModal(currentProject)}
                            title="ערוך פרויקט"
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-version-manager-inline"
                          onClick={() => setIsVersionModalOpen(true)}
                          title="ניהול גרסאות ותאריכי יעד"
                        >
                          <Milestone size={13} />
                          <span>גרסאות ({versions.length})</span>
                        </button>
                        <button
                          type="button"
                          className="btn-project-files-inline"
                          onClick={() => handleOpenEditProjectModal(currentProject)}
                          title="קבצים ומסמכים מצורפים לפרויקט"
                        >
                          <Paperclip size={13} />
                          <span>קבצים ({currentProject.attachments?.length || 0})</span>
                        </button>
                      </h1>
                      <p className="project-desc-subtitle">
                        {currentProject.description}
                        {currentTeam && (
                          <span className="team-belong-chip">
                            שייך ל-{currentTeam.name}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* View Switcher Tabs for Project */}
                  <div className="view-mode-tabs" role="tablist" aria-label="תצוגות משימה">
                    {VIEW_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeProjectView === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          aria-selected={isActive}
                          className={`view-tab-btn ${isActive ? 'active' : ''}`}
                          onClick={() => setActiveProjectView(tab.id)}
                        >
                          <Icon size={15} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Board and Project Views */}
              <Board
                project={currentProject}
                projects={projects}
                teams={teams}
                columns={columns}
                tasks={tasks}
                view={activeProjectView}
                mineOnly={filterMineOnly}
                onToggleMineOnly={() => setFilterMineOnly((prev) => !prev)}
                globalSearch={globalSearch}
                versions={versions}
                currentUserId={effectiveUserId}
                onCreateVersion={handleQuickCreateVersion}
                onOpenVersionManager={() => setIsVersionModalOpen(true)}
                onUpdateTask={handleUpdateTask}
                onMoveTask={handleMoveTask}
                onDeleteTask={handleDeleteTask}
                onAddTask={handleAddTask}
                onAddColumn={handleAddColumn}
                onEditColumn={handleEditColumn}
                onDeleteColumn={handleDeleteColumn}
                onEditProject={handleOpenEditProjectModal}
              />
            </>
          )}

          {/* Empty Project View (When no projects exist or none selected) */}
          {activeNav === 'project' && !currentProject && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '60vh',
                textAlign: 'center',
                padding: '40px 20px',
              }}
            >
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  background: 'var(--surface-sunken, rgba(59, 130, 246, 0.08))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 20,
                  color: 'var(--primary, #3B82F6)',
                }}
              >
                <FolderKanban size={40} />
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 8px', color: 'var(--text-primary)' }}>
                אין עדיין פרויקטים במערכת
              </h2>
              <p style={{ maxWidth: 440, fontSize: '0.95rem', color: 'var(--text-secondary)', margin: '0 0 24px', lineHeight: 1.5 }}>
                המערכת נקייה לחלוטין. צור את הפרויקט הראשון עבור {currentTeam ? `צוות ${currentTeam.name}` : 'הארגון'} כדי להתחיל לנהל משימות, גרסאות ולוחות קנבן.
              </p>
              <button
                type="button"
                className="btn primary"
                style={{ padding: '10px 24px', fontSize: '0.95rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8 }}
                onClick={() => handleOpenNewProjectModal(selectedTeamId || teams[0]?.id || 1)}
              >
                <Plus size={18} />
                <span>צור פרויקט חדש</span>
              </button>
            </div>
          )}

          {/* New Task Modal (Available across all views: Global, Team, Project, Admin) */}
          <NewTaskModal
            isOpen={isNewTaskModalOpen}
            onClose={() => setIsNewTaskModalOpen(false)}
            onSubmit={handleModalCreateTask}
            columns={columns}
            tasks={tasks}
            users={users}
            tags={tags}
            teams={teams}
            projects={projects}
            versions={versions}
            currentUserId={effectiveUserId}
            onCreateVersion={handleQuickCreateVersion}
            projectId={currentProject?.id || projects[0]?.id || 1}
            teamId={currentTeam?.id || teams[0]?.id || 1}
          />

          {/* Team Modal (Create or Edit Team) */}
          <TeamModal
            isOpen={isTeamModalOpen}
            onClose={() => setIsTeamModalOpen(false)}
            teamToEdit={teamToEdit}
            onSave={handleSaveTeam}
            onDelete={handleDeleteTeam}
          />

          {/* Project Modal (Create or Edit Project) */}
          <ProjectModal
            isOpen={isProjectModalOpen}
            onClose={() => setIsProjectModalOpen(false)}
            projectToEdit={projectToEdit}
            teams={teams}
            defaultTeamId={defaultTeamIdForProject}
            onSave={handleSaveProject}
            onDelete={handleDeleteProject}
          />

          {/* Version Management Modal */}
          <VersionManagementModal
            isOpen={isVersionModalOpen}
            onClose={() => setIsVersionModalOpen(false)}
            versions={versions}
            tasks={tasks}
            onSaveVersion={handleSaveVersion}
            onDeleteVersion={handleDeleteVersion}
          />

          {/* User Profile & Hardware Identity Modal (Strictly Read-only for regular users) */}
          <UserProfileModal
            isOpen={isProfileModalOpen}
            onClose={() => setIsProfileModalOpen(false)}
            currentUser={currentUser}
            allUsers={users}
            onNavigateAdmin={handleSelectAdmin}
            onSwitchUser={isEnvAdmin ? handlePreviewUser : undefined}
          />

          {/* Login / Device Identification Modal (First time on new computer) */}
          <LoginModal
            isOpen={isLoginModalOpen}
            onClose={() => setIsLoginModalOpen(false)}
            users={users}
            currentUserId={effectiveUserId}
            onSelectUser={(user) => {
              setCurrentUserId(user.id);
              const osUser = user.computer_username || user.computerUsername || user.computer_name || user.username || '';
              try {
                localStorage.setItem('jira_current_user_id', String(user.id));
                localStorage.setItem('jira_local_computer_username', osUser);
              } catch (e) {}
              setIsLoginModalOpen(false);
            }}
            onRegisterUser={handleRegisterUser}
          />
        </AppShell>
      </MantineProvider>
    </DirectionProvider>
  );
}
