import { ShutdownModal } from '../../components/ShutdownModal';
import { useState, useEffect } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Calendar,
  Check,
  Crown,
  Database,
  Key,
  Laptop,
  LockOpen,
  Mail,
  Milestone,
  Pencil,
  Power,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
  RotateCcw,
} from 'lucide-react';
import type { User, Team, UserRole, ProjectVersion, Task } from '../../api/mock';
import { Avatar } from '../../components/ui';

const VERSION_STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  planned: { label: 'מתוכנן', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)' },
  in_progress: { label: 'בפיתוח', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
  released: { label: 'שוחרר', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)' },
  archived: { label: 'בארכיון', color: '#64748B', bg: 'rgba(100, 116, 139, 0.12)' },
};

interface AdminViewProps {
  users: User[];
  teams: Team[];
  versions?: ProjectVersion[];
  tasks?: Task[];
  onSaveVersion?: (versionData: {
    id?: number;
    name: string;
    release_date?: string | null;
    description?: string;
    status?: 'planned' | 'in_progress' | 'released' | 'archived';
  }) => void;
  onDeleteVersion?: (versionId: number) => void;
  onUpdateUserRole: (userId: number, role: UserRole) => void;
  onAddUser: (userData: { username: string; display_name: string; computer_username?: string; computer_name?: string; role: UserRole }) => void;
  onUpdateTeamMembers: (teamId: number, memberIds: number[]) => void;
  onUpdateTeamLead: (teamId: number, leadUserId: number) => void;
  onToggleUserActive?: (userId: number) => void;
  onTransferUserTeam?: (userId: number, newTeamId: number | null) => void;
  onUpdateUserDetails?: (userId: number, data: { name: string; display_name: string; computer_username?: string; computer_name?: string; role?: UserRole }) => void;
  onResetData?: () => void;
}

const ROLE_INFO: Record<
  UserRole,
  { label: string; icon: typeof ShieldCheck; color: string; desc: string }
> = {
  ADMIN: {
    label: 'מנהל מערכת',
    icon: ShieldAlert,
    color: '#EF4444',
    desc: 'גישה מלאה לכלל הצוותים, הפרויקטים, הגדרות האבטחה ומחיקת ישויות בארגון.',
  },
  TEAM_LEAD: {
    label: 'ראש צוות',
    icon: Crown,
    color: '#F59E0B',
    desc: 'ניהול עובדי הצוות, שיוך פרויקטים לצוות, יצירת עמודות בלוח והגדרת גרסאות יעד.',
  },
  USER: {
    label: 'משתמש',
    icon: UserCheck,
    color: '#3B82F6',
    desc: 'צפייה ועדכון משימות, גרירה בלוח קנבן, כתיבת תגובות וסגירת תת-משימות.',
  },
};

export function AdminView({
  users,
  teams,
  versions = [],
  tasks = [],
  onSaveVersion,
  onDeleteVersion,
  onUpdateUserRole,
  onAddUser,
  onUpdateTeamMembers,
  onUpdateTeamLead,
  onToggleUserActive,
  onTransferUserTeam,
  onUpdateUserDetails,
  onResetData,
}: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'teams' | 'versions'>('users');
  const [editingVerId, setEditingVerId] = useState<number | null>(null);
  const [verName, setVerName] = useState('');
  const [verReleaseDate, setVerReleaseDate] = useState('');
  const [verStatus, setVerStatus] = useState<'planned' | 'in_progress' | 'released' | 'archived'>('in_progress');
  const [verDescription, setVerDescription] = useState('');
  const [versionSearchQuery, setVersionSearchQuery] = useState('');
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [isShutdownModalOpen, setIsShutdownModalOpen] = useState(false);

  // SQLite DB Storage info
  const [storageInfo, setStorageInfo] = useState<{
    engine?: string;
    filePath?: string;
    exists?: boolean;
    size?: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/storage-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStorageInfo(data);
      })
      .catch(() => {});
  }, []);

  // Add User Modal State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newComputerName, setNewComputerName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('USER');

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editComputerUsername, setEditComputerUsername] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('USER');

  useEffect(() => {
    if (!isAddUserOpen && !editingUser) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAddUserOpen) setIsAddUserOpen(false);
        if (editingUser) setEditingUser(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAddUserOpen, editingUser]);

  const handleStartEditUser = (u: User) => {
    setEditingUser(u);
    setEditDisplayName(u.name || u.display_name);
    setEditComputerUsername(u.computer_username || u.computerUsername || u.computer_name || u.computerName || u.username);
    setEditRole(u.role);
  };

  const handleSaveEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editDisplayName.trim()) return;
    const cleanComp = editComputerUsername.trim();
    onUpdateUserDetails?.(editingUser.id, {
      name: editDisplayName.trim(),
      display_name: editDisplayName.trim(),
      computer_username: cleanComp,
      computer_name: cleanComp,
      role: editRole,
    });
    setEditingUser(null);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newDisplayName.trim()) return;
    const cleanComp = (newComputerName.trim() || newUsername.trim());
    onAddUser({
      username: newUsername.trim(),
      display_name: newDisplayName.trim(),
      computer_username: cleanComp,
      computer_name: cleanComp,
      role: newRole,
    });
    setNewUsername('');
    setNewDisplayName('');
    setNewComputerName('');
    setNewRole('USER');
    setIsAddUserOpen(false);
  };

  const handleAddMemberToTeam = (teamId: number, userId: number) => {
    if (onTransferUserTeam) {
      onTransferUserTeam(userId, teamId);
    } else {
      const team = teams.find((t) => t.id === teamId);
      if (!team) return;
      if (!team.member_user_ids.includes(userId)) {
        onUpdateTeamMembers(teamId, [...team.member_user_ids, userId]);
      }
    }
  };

  const handleRemoveMemberFromTeam = (teamId: number, userId: number) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    onUpdateTeamMembers(teamId, team.member_user_ids.filter((id) => id !== userId));
  };

  return (
    <div className="admin-view-container">
      {/* Admin Header */}
      <div className="admin-header-banner">
        <div className="admin-header-left">
          <span className="admin-shield-badge">
            <ShieldCheck size={24} />
          </span>
          <div>
            <h2>ניהול מערכת והרשאות (Admin Panel)</h2>
            <p className="meta">ניהול משתמשי המערכת, תפקידים, דרגות הרשאה ושיוך עובדים לצוותים</p>
          </div>
        </div>

        <div className="admin-tabs-nav">
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>משתמשים והרשאות</span>
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'teams' ? 'active' : ''}`}
            onClick={() => setActiveTab('teams')}
          >
            <Shield size={16} />
            <span>שיוך עובדים לצוותים</span>
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'versions' ? 'active' : ''}`}
            onClick={() => setActiveTab('versions')}
          >
            <Milestone size={16} />
            <span>ניהול גרסאות ({versions.length})</span>
          </button>

          {onResetData && (
            <button
              type="button"
              className="btn sm danger outline"
              style={{ marginInlineStart: 'auto', gap: 6 }}
              onClick={() => {
                if (window.confirm('האם אתה בטוח שברצונך לאפס את כל נתוני המערכת לברירת המחדל? כל המשימות, הגרסאות והמשתמשים החדשים יאותחלו.')) {
                  onResetData();
                }
              }}
              title="איפוס נתוני האפליקציה למצב ברירת מחדל"
            >
              <RotateCcw size={13} />
              <span>איפוס נתונים לברירת מחדל</span>
            </button>
          )}
          <button
            type="button"
            className="btn sm danger"
            style={{ gap: 6, backgroundColor: '#DC2626', color: '#FFFFFF', borderColor: '#DC2626', cursor: 'pointer', marginInlineStart: onResetData ? '8px' : 'auto' }}
            onClick={() => setIsShutdownModalOpen(true)}
            title="סגירת שרת המערכת עבור כל המשתמשים"
          >
            <Power size={13} />
            <span>כיבוי שרת (סגירה לכולם)</span>
          </button>
        </div>
      </div>

      {/* Database & Lock Status Strip */}
      <div className="admin-db-status-strip">
        <div className="admin-db-status-pill">
          <Database size={13} style={{ color: '#10B981' }} />
          <span>מסד נתונים: <strong>SQLite (.db)</strong></span>
        </div>
        <div className="admin-db-status-pill">
          <LockOpen size={13} style={{ color: '#3B82F6' }} />
          <span>מצב נעילה: <strong>קריאה/כתיבה נקודתית וסגירה מיידית (ללא תפיסת קובץ)</strong></span>
        </div>
        {storageInfo?.filePath && (
          <div className="admin-db-status-path" title={storageInfo.filePath}>
            <span>נתיב: <code dir="ltr">{storageInfo.filePath}</code></span>
            {storageInfo.size !== undefined && (
              <span className="admin-db-size" dir="ltr">({(storageInfo.size / 1024).toFixed(1)} KB)</span>
            )}
          </div>
        )}
      </div>

      {/* Tab 1: Users & Roles */}
      {activeTab === 'users' && (
        <div className="admin-tab-content">
          {/* Roles Matrix Cards */}
          <div className="roles-overview-grid">
            {(Object.keys(ROLE_INFO) as UserRole[]).map((r) => {
              const info = ROLE_INFO[r];
              const Icon = info.icon;
              const count = users.filter((u) => u.role === r).length;
              return (
                <div key={r} className="role-card" style={{ '--role-color': info.color } as React.CSSProperties}>
                  <div className="role-card-top">
                    <span className="role-icon-box" style={{ backgroundColor: info.color + '22', color: info.color }}>
                      <Icon size={18} />
                    </span>
                    <span className="role-badge-pill" style={{ color: info.color }}>
                      {info.label}
                    </span>
                    <span className="role-count-num">{count} משתמשים</span>
                  </div>
                  <p className="role-desc-text">{info.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Users Table Card */}
          <div className="analytics-panel full-width">
            <div className="panel-header">
              <div>
                <h3>רשימת משתמשי המערכת</h3>
                <span className="meta">עדכון הרשאות ישיר בלחיצה על התפקיד</span>
              </div>
              <button
                type="button"
                className="btn primary sm"
                onClick={() => setIsAddUserOpen(true)}
              >
                <UserPlus size={14} />
                <span>הוסף משתמש מערכת</span>
              </button>
            </div>

            {/* Team Transfer Policy Callout */}
            <div className="admin-team-transfer-callout">
              <span className="callout-icon">💡</span>
              <div className="callout-content">
                <strong>מדיניות שיוך והעברת עובדים בין צוותים:</strong>
                <span>
                  {' '}בעת העברת משתמש לצוות אחר, <strong>כל משימות העבר שלו נשארות שמורות בצוות ובפרויקט המקוריים שבהם נוצרו</strong>. בצוות החדש ניתן להמשיך ולפתוח עבורו משימות חדשות כרגיל.
                </span>
              </div>
            </div>

            <div className="admin-users-table-wrap">
              <table className="list-table admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>משתמש</th>
                    <th>שם מלא לתצוגה</th>
                    <th>שם משתמש (Username)</th>
                    <th style={{ width: 170 }}>שם משתמש במחשב</th>
                    <th style={{ width: 180 }}>שיוך לצוות (Team)</th>
                    <th style={{ width: 170 }}>רמת הרשאה ותפקיד</th>
                    <th style={{ width: 130 }}>סטטוס</th>
                    <th style={{ width: 180 }}>פעולות</th>
                    <th style={{ width: 120 }}>תאריך הצטרפות</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const roleInfo = ROLE_INFO[user.role] || ROLE_INFO.USER;
                    const isActive = user.is_active !== false && user.isActive !== false;
                    const userTeam = teams.find((t) => t.member_user_ids.includes(user.id));
                    return (
                      <tr key={user.id} className={`list-row ${!isActive ? 'admin-user-inactive' : ''}`}>
                        <td>
                          <Avatar name={user.name} size={30} showStatus isOnline={isActive} />
                        </td>
                        <td>
                          <div className="user-name-cell">
                            <span className="user-table-name">{user.name}</span>
                            <button
                              type="button"
                              className="btn-edit-user-inline"
                              onClick={() => handleStartEditUser(user)}
                              title="ערוך שם לתצוגה או שם משתמש במחשב"
                            >
                              <Pencil size={11} />
                            </button>
                            {!isActive && <span className="inactive-badge-tag">עזב</span>}
                          </div>
                        </td>
                        <td>
                          <span className="user-table-username" dir="ltr">@{user.username}</span>
                        </td>
                        <td>
                          <span className="user-table-computer-code" dir="ltr">
                            <Laptop size={12} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
                            {user.computer_username || user.computerUsername || user.computer_name || user.username}
                          </span>
                        </td>
                        <td>
                          <select
                            className="role-select-box team-select-box"
                            value={userTeam?.id || ''}
                            disabled={!isActive}
                            onChange={(e) => {
                              const tid = e.target.value ? Number(e.target.value) : null;
                              onTransferUserTeam?.(user.id, tid);
                            }}
                            title="העבר צוות (המשימות הקיימות יישארו בצוות המקורי, ניתן יהיה לפתוח לו משימות בצוות החדש)"
                          >
                            <option value="">ללא שיוך צוות</option>
                            {teams.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            className="role-select-box"
                            value={user.role}
                            style={{ color: roleInfo.color }}
                            disabled={!isActive}
                            onChange={(e) => onUpdateUserRole(user.id, e.target.value as UserRole)}
                          >
                            <option value="ADMIN">מנהל מערכת (Admin)</option>
                            <option value="TEAM_LEAD">ראש צוות (Team Lead)</option>
                            <option value="USER">משתמש (User)</option>
                          </select>
                        </td>
                        <td>
                          {isActive ? (
                            <span className="user-status-pill active">
                              <span className="user-status-dot active" />
                              פעיל
                            </span>
                          ) : (
                            <span className="user-status-pill inactive">
                              <span className="user-status-dot inactive" />
                              לא פעיל (עזב)
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="admin-actions-cell">
                            <button
                              type="button"
                              className="btn sm secondary outline"
                              onClick={() => handleStartEditUser(user)}
                              title="ערוך שם לתצוגה, שם מחשב או תפקיד"
                            >
                              <Pencil size={12} />
                              <span>ערוך פרטים</span>
                            </button>
                            {onToggleUserActive && (
                              <button
                                type="button"
                                className={`btn sm ${isActive ? 'danger outline' : 'primary outline'}`}
                                onClick={() => onToggleUserActive(user.id)}
                                title={isActive ? 'סמן כעובד שעזב (Inactive) - משימות קיימות יישארו אך לא ניתן לשייך משימות חדשות' : 'הפעל מחדש את המשתמש'}
                              >
                                {isActive ? (
                                  <>
                                    <UserX size={12} />
                                    <span>הפוך ללא פעיל</span>
                                  </>
                                ) : (
                                  <>
                                    <UserCheck size={12} />
                                    <span>הפעל מחדש</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="meta">{user.created_at}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Team Memberships */}
      {activeTab === 'teams' && (() => {
        const totalTeams = teams.length;
        const activeUsers = users.filter((u) => u.is_active !== false && u.isActive !== false);
        const assignedUserIds = new Set(teams.flatMap((t) => t.member_user_ids));
        const assignedCount = activeUsers.filter((u) => assignedUserIds.has(u.id)).length;
        const unassignedUsers = activeUsers.filter((u) => !assignedUserIds.has(u.id));

        const filteredTeams = teams.filter((t) => {
          const q = teamSearchQuery.trim().toLowerCase();
          if (!q) return true;
          if (t.name.toLowerCase().includes(q)) return true;
          if (t.description?.toLowerCase().includes(q)) return true;
          const teamMemberNames = users
            .filter((u) => t.member_user_ids.includes(u.id))
            .map((u) => u.name.toLowerCase());
          return teamMemberNames.some((name) => name.includes(q));
        });

        return (
          <div className="admin-tab-content admin-teams-tab">
            {/* Top KPI Stats Strip */}
            <div className="teams-management-stats-strip">
              <div className="team-stat-card">
                <div className="stat-card-icon-badge" style={{ color: '#3B82F6', background: 'rgba(59, 130, 246, 0.12)' }}>
                  <Shield size={20} />
                </div>
                <div className="stat-card-data">
                  <span className="stat-card-number">{totalTeams}</span>
                  <span className="stat-card-title">צוותים מוגדרים במערכת</span>
                </div>
              </div>

              <div className="team-stat-card">
                <div className="stat-card-icon-badge" style={{ color: '#10B981', background: 'rgba(16, 185, 129, 0.12)' }}>
                  <UserCheck size={20} />
                </div>
                <div className="stat-card-data">
                  <span className="stat-card-number">{assignedCount} / {activeUsers.length}</span>
                  <span className="stat-card-title">עובדים משובצים בצוותים</span>
                </div>
              </div>

              <div className={`team-stat-card ${unassignedUsers.length > 0 ? 'has-unassigned' : ''}`}>
                <div
                  className="stat-card-icon-badge"
                  style={{
                    color: unassignedUsers.length > 0 ? '#F59E0B' : '#10B981',
                    background: unassignedUsers.length > 0 ? 'rgba(245, 158, 11, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                  }}
                >
                  {unassignedUsers.length > 0 ? <AlertCircle size={20} /> : <Check size={20} />}
                </div>
                <div className="stat-card-data">
                  <span className="stat-card-number">{unassignedUsers.length}</span>
                  <span className="stat-card-title">
                    {unassignedUsers.length > 0 ? 'עובדים הממתינים לשיבוץ' : 'כל העובדים משובצים!'}
                  </span>
                </div>
              </div>
            </div>

            {/* Unassigned Employees Shelf (Visible when any employee has no team) */}
            {unassignedUsers.length > 0 && (
              <div className="unassigned-shelf-container">
                <div className="unassigned-shelf-header">
                  <div className="shelf-header-title">
                    <span className="shelf-pulse-dot" />
                    <AlertCircle size={16} style={{ color: '#F59E0B' }} />
                    <h4>עובדים הממתינים לשיבוץ בצוות ({unassignedUsers.length})</h4>
                  </div>
                  <span className="shelf-hint">שבץ עובד לצוות עבודה בלחיצה אחת:</span>
                </div>

                <div className="unassigned-users-chips-grid">
                  {unassignedUsers.map((user) => (
                    <div key={user.id} className="unassigned-user-chip">
                      <Avatar name={user.name} size={30} isOnline />
                      <div className="unassigned-chip-info">
                        <span className="unassigned-chip-name">{user.name}</span>
                        <span className="unassigned-chip-role">{user.roleLabel || user.role}</span>
                      </div>
                      <div className="unassigned-chip-action">
                        <select
                          className="unassigned-action-select"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleAddMemberToTeam(Number(e.target.value), user.id);
                              e.target.value = '';
                            }
                          }}
                        >
                          <option value="" disabled>
                            + שייך לצוות...
                          </option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Toolbar: Search and Transfer Guideline */}
            <div className="admin-teams-toolbar">
              <div className="teams-search-wrap">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  className="teams-search-input"
                  placeholder="חיפוש צוות או עובד בצוות..."
                  value={teamSearchQuery}
                  onChange={(e) => setTeamSearchQuery(e.target.value)}
                />
                {teamSearchQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setTeamSearchQuery('')}
                    title="נקה חיפוש"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="admin-teams-hint">
                <span className="hint-icon">💡</span>
                <span>
                  העברת עובד לצוות אחר שומרת אוטומטית את כל משימותיו והיסטוריית הביצוע שלו בפרויקט המקורי.
                </span>
              </div>
            </div>

            {/* Teams Grid */}
            <div className="team-cards-grid-v2">
              {filteredTeams.map((team) => {
                const teamMembers = users.filter((u) => team.member_user_ids.includes(u.id));
                const availableUsers = users.filter(
                  (u) => !team.member_user_ids.includes(u.id) && u.is_active !== false && u.isActive !== false
                );
                const leadUser = users.find((u) => u.id === team.lead_user_id);

                return (
                  <div key={team.id} className="team-card-v2" style={{ '--team-color': team.color } as any}>
                    {/* Team Top Accent Bar */}
                    <div className="team-card-accent-strip" style={{ backgroundColor: team.color }} />

                    {/* Team Card Header */}
                    <div className="team-card-header-v2">
                      <div
                        className="team-avatar-box"
                        style={{
                          backgroundColor: `${team.color}15`,
                          color: team.color,
                          borderColor: `${team.color}35`,
                        }}
                      >
                        <span className="team-avatar-letter">{team.name.charAt(0)}</span>
                      </div>

                      <div className="team-title-wrap">
                        <div className="team-name-row">
                          <h4 className="team-name-text">{team.name}</h4>
                          <span
                            className="team-members-badge"
                            style={{
                              backgroundColor: `${team.color}12`,
                              color: team.color,
                              borderColor: `${team.color}30`,
                            }}
                          >
                            <Users size={12} />
                            <span>{teamMembers.length} עובדים</span>
                          </span>
                        </div>
                        {team.description && (
                          <p className="team-description-text" title={team.description}>
                            {team.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Team Lead Showcase Box */}
                    <div className="team-lead-box-v2">
                      <div className="lead-box-top">
                        <div className="lead-badge-title">
                          <Crown size={14} className="crown-icon" />
                          <span>ראש צוות</span>
                        </div>

                        <select
                          className="lead-select-dropdown"
                          value={team.lead_user_id || ''}
                          onChange={(e) => onUpdateTeamLead(team.id, Number(e.target.value))}
                          title="שנה או בחר ראש צוות"
                        >
                          <option value="">בחר ראש צוות...</option>
                          {users
                            .filter((u) => u.is_active !== false && u.isActive !== false)
                            .map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name} {team.member_user_ids.includes(u.id) ? '(חבר צוות)' : `(${u.roleLabel})`}
                              </option>
                            ))}
                        </select>
                      </div>

                      {leadUser ? (
                        <div className="lead-user-profile">
                          <Avatar name={leadUser.name} size={32} isOnline={leadUser.is_active !== false} />
                          <div className="lead-user-text">
                            <span className="lead-user-name">{leadUser.name}</span>
                            <span className="lead-user-sub">
                              {leadUser.roleLabel || 'ראש צוות'} • {leadUser.computer_username || leadUser.username}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="lead-user-unassigned">
                          <span>לא הוגדר ראש צוות — בחר מהרשימה</span>
                        </div>
                      )}
                    </div>

                    {/* Members Section */}
                    <div className="team-members-list-wrapper">
                      <div className="members-header-label">
                        <span>חברי הצוות ({teamMembers.length})</span>
                      </div>

                      {teamMembers.length === 0 ? (
                        <div className="team-empty-state">
                          <Users size={24} className="empty-icon" />
                          <span>אין עדיין עובדים בצוות זה</span>
                          <small>בחר עובד מהרשימה מטה לצירוף מידי</small>
                        </div>
                      ) : (
                        <div className="team-members-items-container">
                          {teamMembers.map((member) => {
                            const isLead = member.id === team.lead_user_id;
                            const isMemberActive = member.is_active !== false && member.isActive !== false;
                            const otherTeams = teams.filter((t) => t.id !== team.id);

                            return (
                              <div
                                key={member.id}
                                className={`member-row-card ${isLead ? 'is-lead-member' : ''} ${!isMemberActive ? 'is-inactive-member' : ''}`}
                              >
                                <div className="member-main-info">
                                  <Avatar name={member.name} size={28} isOnline={isMemberActive} />
                                  <div className="member-name-group">
                                    <div className="member-title-line">
                                      <span className="member-display-name">{member.name}</span>
                                      {isLead && (
                                        <span className="lead-crown-pill" title="מוביל הצוות">
                                          <Crown size={11} />
                                          <span>ראש צוות</span>
                                        </span>
                                      )}
                                    </div>
                                    <div className="member-sub-line">
                                      <span className="member-role-chip">{member.roleLabel || member.role}</span>
                                      {!isMemberActive && (
                                        <span className="member-departed-chip">עזב/ה</span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="member-actions-group">
                                  {/* Quick Transfer to another team */}
                                  {otherTeams.length > 0 && onTransferUserTeam && (
                                    <select
                                      className="member-transfer-select"
                                      defaultValue=""
                                      title="העבר עובד זה לצוות אחר"
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          handleAddMemberToTeam(Number(e.target.value), member.id);
                                          e.target.value = '';
                                        }
                                      }}
                                    >
                                      <option value="" disabled>
                                        העבר צוות...
                                      </option>
                                      {otherTeams.map((ot) => (
                                        <option key={ot.id} value={ot.id}>
                                          → {ot.name}
                                        </option>
                                      ))}
                                    </select>
                                  )}

                                  <button
                                    type="button"
                                    className="btn-remove-member-v2"
                                    onClick={() => handleRemoveMemberFromTeam(team.id, member.id)}
                                    title={`הסר את ${member.name} מצוות ${team.name}`}
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Add Member Footer */}
                    <div className="team-card-footer-add">
                      {availableUsers.length > 0 ? (
                        <div className="add-member-control">
                          <UserPlus size={14} className="control-icon" />
                          <select
                            className="add-member-dropdown-v2"
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAddMemberToTeam(team.id, Number(e.target.value));
                                e.target.value = '';
                              }
                            }}
                          >
                            <option value="" disabled>
                              + הוסף עובד לצוות {team.name}...
                            </option>
                            {availableUsers.map((u) => {
                              const otherTeam = teams.find((t) => t.id !== team.id && t.member_user_ids.includes(u.id));
                              return (
                                <option key={u.id} value={u.id}>
                                  {u.name} {otherTeam ? `(מועבר מ-${otherTeam.name})` : `(${u.roleLabel || u.role})`}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      ) : (
                        <div className="all-members-assigned-notice">
                          <Check size={13} />
                          <span>כל עובדי המערכת כבר משויכים לצוות זה</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* TAB 3: Version Management */}
      {activeTab === 'versions' && (
        <div className="admin-section" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="admin-section-header">
            <div>
              <h3>ניהול גרסאות ותאריכי יעד</h3>
              <p className="meta">הוספה, עריכה ומחיקה של גרסאות מערכת ומעקב אחר התקדמות המשימות בכל גרסה</p>
            </div>
          </div>

          {onSaveVersion && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!verName.trim()) return;
                onSaveVersion({
                  id: editingVerId ?? undefined,
                  name: verName.trim(),
                  release_date: verReleaseDate || null,
                  status: verStatus,
                  description: verDescription.trim(),
                });
                setEditingVerId(null);
                setVerName('');
                setVerReleaseDate('');
                setVerStatus('in_progress');
                setVerDescription('');
              }}
              className="version-form-box"
            >
              <div className="version-form-title">
                <span className="font-semibold text-sm">
                  {editingVerId ? 'עריכת גרסה קיימת' : 'הוספת גרסת יעד חדשה'}
                </span>
                {editingVerId && (
                  <button
                    type="button"
                    className="btn ghost xs"
                    onClick={() => {
                      setEditingVerId(null);
                      setVerName('');
                      setVerReleaseDate('');
                      setVerStatus('in_progress');
                      setVerDescription('');
                    }}
                  >
                    בטל עריכה
                  </button>
                )}
              </div>

              <div className="version-inputs-grid">
                <div className="form-group">
                  <label className="form-label required">שם הגרסה</label>
                  <input
                    type="text"
                    className="field"
                    placeholder="לדוגמה: v2.3.0"
                    value={verName}
                    onChange={(e) => setVerName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">תאריך יעד / שחרור</label>
                  <input
                    type="date"
                    className="field"
                    value={verReleaseDate}
                    onChange={(e) => setVerReleaseDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">סטטוס הגרסה</label>
                  <select
                    className="field"
                    value={verStatus}
                    onChange={(e) => setVerStatus(e.target.value as any)}
                  >
                    <option value="planned">מתוכנן (Planned)</option>
                    <option value="in_progress">בפיתוח (In Progress)</option>
                    <option value="released">שוחרר (Released)</option>
                    <option value="archived">בארכיון (Archived)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">תיאור קצר</label>
                  <input
                    type="text"
                    className="field"
                    placeholder="לדוגמה: שחרור מודול חדש"
                    value={verDescription}
                    onChange={(e) => setVerDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="version-form-actions">
                <button type="submit" className="btn primary sm" disabled={!verName.trim()}>
                  {editingVerId ? <Check size={14} /> : <Plus size={14} />}
                  <span>{editingVerId ? 'שמור שינויים בגרסה' : 'צור גרסה חדשה'}</span>
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 360 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  insetInlineStart: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                className="field"
                placeholder="חיפוש לפי שם גרסה..."
                value={versionSearchQuery}
                onChange={(e) => setVersionSearchQuery(e.target.value)}
                style={{ paddingInlineStart: 36, paddingInlineEnd: versionSearchQuery ? 32 : 12, width: '100%' }}
              />
              {versionSearchQuery && (
                <button
                  type="button"
                  onClick={() => setVersionSearchQuery('')}
                  title="נקה חיפוש"
                  style={{
                    position: 'absolute',
                    insetInlineEnd: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    padding: 2,
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {(() => {
            const q = versionSearchQuery.trim().toLowerCase();
            const filteredVersions = q
              ? versions.filter(
                  (v) =>
                    v.name.toLowerCase().includes(q) ||
                    (v.description || '').toLowerCase().includes(q)
                )
              : versions;
            return (
              <div className="versions-table-wrap">
                <table className="list-table admin-table">
                  <thead>
                    <tr>
                      <th>גרסה</th>
                      <th>תאריך יעד</th>
                      <th>סטטוס</th>
                      <th>משימות</th>
                      <th>תיאור</th>
                      <th style={{ width: 90 }}>פעולות</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVersions.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                          {versions.length === 0
                            ? 'אין עדיין גרסאות מוגדרות. צור גרסה חדשה בטופס למעלה!'
                            : `לא נמצאו גרסאות התואמות לחיפוש "${versionSearchQuery}"`}
                        </td>
                      </tr>
                    ) : (
                      filteredVersions.map((ver) => {
                    const verTasks = tasks.filter(
                      (t) => (t.target_version || t.targetVersion)?.trim() === ver.name.trim()
                    );
                    const count = verTasks.length;
                    const doneCount = verTasks.filter((t) => {
                      const colId = t.column_id || t.columnId;
                      return t.completed_at || (colId !== undefined && (colId % 100 === 4 || colId === 4));
                    }).length;
                    const pct = count > 0 ? Math.round((doneCount / count) * 100) : 0;
                    const statusInfo =
                      VERSION_STATUS_LABELS[ver.status || 'in_progress'] || VERSION_STATUS_LABELS.in_progress;
                    const dateDisplay = ver.release_date || ver.releaseDate;

                    return (
                      <tr key={ver.id} className="list-row">
                        <td>
                          <span className="target-version-badge" style={{ fontSize: 13, padding: '3px 8px' }}>
                            <Milestone size={12} style={{ marginInlineEnd: 4 }} />
                            {ver.name}
                          </span>
                        </td>
                        <td>
                          {dateDisplay ? (
                            <span className="meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Calendar size={13} />
                              {new Date(dateDisplay).toLocaleDateString('he-IL')}
                            </span>
                          ) : (
                            <span className="meta">לא נקבע</span>
                          )}
                        </td>
                        <td>
                          <span
                            className="user-status-pill"
                            style={{
                              color: statusInfo.color,
                              backgroundColor: statusInfo.bg,
                            }}
                          >
                            {statusInfo.label}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 140 }}>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '0.78rem',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <span>{count === 1 ? 'משימה אחת' : `${count} משימות`}</span>
                              <span>
                                {doneCount} הושלמו ({pct}%)
                              </span>
                            </div>
                            <div
                              style={{
                                height: 6,
                                background: 'var(--bg-tertiary, #e2e8f0)',
                                borderRadius: 3,
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  height: '100%',
                                  width: `${pct}%`,
                                  background: pct === 100 ? '#10B981' : '#3B82F6',
                                  borderRadius: 3,
                                  transition: 'width 0.3s ease',
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="meta" style={{ fontSize: 12 }}>
                            {ver.description || '—'}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions-group" style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="icon-btn xs"
                              onClick={() => {
                                setEditingVerId(ver.id);
                                setVerName(ver.name);
                                setVerReleaseDate(ver.release_date || ver.releaseDate || '');
                                setVerStatus(ver.status || 'in_progress');
                                setVerDescription(ver.description || '');
                              }}
                              title="ערוך גרסה"
                            >
                              <Pencil size={12} />
                            </button>
                            {onDeleteVersion && (
                              <button
                                type="button"
                                className="icon-btn xs text-danger"
                                onClick={() => {
                                  if (window.confirm(`למחוק את הגרסה "${ver.name}"?`)) {
                                    onDeleteVersion(ver.id);
                                  }
                                }}
                                title="מחק גרסה"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
            );
          })()}

          {(() => {
            const registeredNames = new Set(versions.map((v) => v.name.trim().toLowerCase()));
            const unlistedMap = new Map<string, number>();
            for (const t of tasks) {
              const tv = (t.target_version || t.targetVersion || '').trim();
              if (tv && !registeredNames.has(tv.toLowerCase())) {
                unlistedMap.set(tv, (unlistedMap.get(tv) || 0) + 1);
              }
            }
            const unlisted = Array.from(unlistedMap.entries());
            if (unlisted.length === 0) return null;
            return (
              <div className="version-form-box" style={{ gap: 10 }}>
                <div className="version-form-title">
                  <span className="font-semibold text-sm">
                    גרסאות שמופיעות במשימות ואינן רשומות עדיין ({unlisted.length}):
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {unlisted.map(([vName, count]) => (
                    <div
                      key={vName}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '5px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-surface)',
                        fontSize: 12.5,
                      }}
                    >
                      <span className="target-version-badge">{vName}</span>
                      <span className="meta">({count} משימות)</span>
                      {onSaveVersion && (
                        <button
                          type="button"
                          className="btn primary xs"
                          onClick={() =>
                            onSaveVersion({
                              name: vName,
                              status: 'in_progress',
                              description: '',
                              release_date: null,
                            })
                          }
                        >
                          <Plus size={12} />
                          <span>הוסף לרשימה</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Add User Modal */}
      {isAddUserOpen && (
        <div className="modal-backdrop" onClick={() => setIsAddUserOpen(false)} role="dialog">
          <div className="modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <header className="modal-header">
              <div className="modal-title-wrap">
                <span className="modal-icon-badge">
                  <UserPlus size={18} />
                </span>
                <div>
                  <h3>הוספת משתמש מערכת חדש</h3>
                  <p className="modal-subtitle">הגדרת פרטי משתמש ורמת הרשאה בארגון</p>
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setIsAddUserOpen(false)} aria-label="סגור חלון">
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleCreateUser}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">שם מלא (Display Name)</label>
                  <input
                    autoFocus
                    dir="auto"
                    className="field input-lg"
                    placeholder="לדוגמה: רון שחר"
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">שם משתמש (Username באנגלית)</label>
                  <input
                    className="field"
                    placeholder="ron_s"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">
                    <Laptop size={13} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
                    שם משתמש במחשב (OS Username)
                  </label>
                  <input
                    dir="ltr"
                    className="field"
                    placeholder="למשל: adir7"
                    value={newComputerName}
                    onChange={(e) => setNewComputerName(e.target.value)}
                    required
                  />
                  <span className="field-hint">המערכת תזהה את המשתמש אוטומטית לפי שם משתמש במחשב זה בהתחברות</span>
                </div>

                <div className="form-group">
                  <label className="form-label required">רמת הרשאה (Role)</label>
                  <select
                    className="field"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                  >
                    <option value="USER">משתמש רגיל (User)</option>
                    <option value="TEAM_LEAD">ראש צוות (Team Lead)</option>
                    <option value="ADMIN">מנהל מערכת (Admin)</option>
                  </select>
                </div>
              </div>

              <footer className="modal-footer">
                <div />
                <div className="modal-actions">
                  <button type="button" className="btn ghost" onClick={() => setIsAddUserOpen(false)}>
                    ביטול
                  </button>
                  <button type="submit" className="btn primary" disabled={!newUsername.trim() || !newDisplayName.trim() || !newComputerName.trim()}>
                    הוסף משתמש
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal (Name, Computer, Role) */}
      {editingUser && (
        <div className="modal-backdrop" onClick={() => setEditingUser(null)} role="dialog">
          <div className="modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <header className="modal-header">
              <div className="modal-title-wrap">
                <span className="modal-icon-badge">
                  <Pencil size={18} />
                </span>
                <div>
                  <h3>עריכת פרטי משתמש במערכת</h3>
                  <p className="modal-subtitle">עדכון שם מלא לתצוגה ושם משתמש במחשב</p>
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditingUser(null)} aria-label="סגור חלון">
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleSaveEditUser}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">שם מלא לתצוגה (Display Name)</label>
                  <input
                    autoFocus
                    dir="auto"
                    className="field input-lg"
                    placeholder="לדוגמה: אדיר כהן"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    required
                  />
                  <span className="field-hint">
                    שם זה מופיע בכל המשימות, הכרטיסיות, התגובות ופעילויות המערכת
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label required">
                    <Laptop size={13} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
                    שם משתמש במחשב לזיהוי (OS Username)
                  </label>
                  <input
                    dir="ltr"
                    className="field"
                    placeholder="למשל: adir7"
                    value={editComputerUsername}
                    onChange={(e) => setEditComputerUsername(e.target.value)}
                    required
                  />
                  <span className="field-hint">
                    המערכת מזהה את המשתמש בכניסה אוטומטית לפי שם משתמש במחשב זה
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label required">רמת הרשאה ותפקיד (Role)</label>
                  <select
                    className="field"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                  >
                    <option value="USER">משתמש רגיל (User)</option>
                    <option value="TEAM_LEAD">ראש צוות (Team Lead)</option>
                    <option value="ADMIN">מנהל מערכת (Admin)</option>
                  </select>
                </div>
              </div>

              <footer className="modal-footer">
                <div />
                <div className="modal-actions">
                  <button type="button" className="btn ghost" onClick={() => setEditingUser(null)}>
                    ביטול
                  </button>
                  <button
                    type="submit"
                    className="btn primary"
                    disabled={!editDisplayName.trim() || !editComputerUsername.trim()}
                  >
                    שמור שינויים
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}
      <ShutdownModal isOpen={isShutdownModalOpen} onClose={() => setIsShutdownModalOpen(false)} />
    </div>
  );
}
