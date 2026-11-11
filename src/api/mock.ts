export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type UserRole = 'ADMIN' | 'TEAM_LEAD' | 'USER';

export interface User {
  id: number;
  username: string;
  display_name: string;
  name: string; // alias to display_name
  computer_username?: string; // Computer OS Username (e.g. adir7, dana_c)
  computerUsername?: string; // alias
  computer_name?: string; // backward compatible alias
  computerName?: string; // backward compatible alias
  role: UserRole;
  roleLabel: string;
  email?: string;
  created_at: string;
  is_active?: boolean;
  isActive?: boolean;
  version: number;
}

export interface Team {
  id: number;
  name: string;
  description: string;
  color: string;
  lead_user_id?: number;
  member_user_ids: number[];
  created_at: string;
}

export interface FileAttachment {
  id: string | number;
  name: string;
  size: number;
  type: string;
  url: string; // Base64 data URL
  uploaded_at: string;
  uploaded_by?: number;
}

export interface Project {
  id: number;
  team_id: number;
  teamId: number; // alias
  name: string;
  key: string;
  description: string;
  color: string;
  created_by: number;
  created_at: string;
  updated_at: string;
  is_archived: number;
  sort_order: number;
  version: number;
  attachments?: FileAttachment[];
}

export interface Column {
  id: number;
  project_id: number;
  projectId: number; // alias
  name: string;
  color: string;
  sort_order: number;
  version: number;
}

export interface Subtask {
  id: number;
  text: string;
  done: boolean;
  doneByColumn?: Record<number, boolean>;
}

export interface Comment {
  id: number;
  task_id?: number;
  user_id?: number;
  userId?: number;
  text: string;
  image_url?: string;
  image_name?: string;
  created_at?: string;
  at?: string;
  updated_at?: string;
  is_edited?: boolean;
  version?: number;
}

export interface TaskHistoryItem {
  id?: number;
  task_id?: number;
  action?: string;
  old_value?: string | null;
  new_value?: string | null;
  text: string;
  created_at: string;
  user_id?: number;
}

export interface TaskHistory {
  id: number;
  task_id: number;
  user_id: number;
  action: string;
  old_value?: string | null;
  new_value?: string | null;
  created_at: string;
}

export interface Task {
  id: number;
  project_id: number;
  projectId: number; // alias
  column_id: number;
  columnId: number; // alias
  status?: string;
  team_id?: number | null;
  teamId?: number | null; // alias
  jira_key?: string;
  jiraKey?: string; // alias e.g. "JIRA-104"
  target_version?: string;
  targetVersion?: string; // alias e.g. "v1.2.0"
  title: string;
  description: string;
  priority: Priority;
  assignee_id: number | null;
  assigneeId: number | null; // alias
  minion_ids?: number[];
  minionIds?: number[]; // alias for co-assignees / contributors ("מיניונים")
  start_date?: string | null;
  startDate?: string | null; // alias
  due_date: string | null;
  dueDate: string | null; // alias
  completed_at?: string | null;
  completedAt?: string | null; // actual completion date for Done tasks
  created_by: number;
  sort_order: number;
  is_archived: number;
  version: number;
  created_at: string;
  updated_at: string;
  tag_ids: number[];
  tagIds: number[]; // alias
  attachments?: FileAttachment[];
  subtasks: Subtask[];
  comments: Comment[];
  history: (string | TaskHistoryItem)[];
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface ProjectVersion {
  id: number;
  project_id?: number | null;
  projectId?: number | null;
  name: string;
  release_date?: string | null;
  releaseDate?: string | null;
  description?: string;
  status?: 'planned' | 'in_progress' | 'released' | 'archived';
  created_at?: string;
}

export interface AppNotification {
  id: number;
  title: string;
  subtitle: string;
  time: string;
  read: boolean;
  type: 'mention' | 'overdue' | 'assigned' | 'completed' | 'comment';
}

export const ME = 1;

export const tags: Tag[] = [
  { id: 1, name: 'ממשק UI', color: '#8B5CF6' },
  { id: 2, name: 'Backend', color: '#0D9488' },
  { id: 3, name: 'QA ובדיקות', color: '#EA580C' },
  { id: 4, name: 'RTL', color: '#2563EB' },
  { id: 5, name: 'אבטחה', color: '#E11D48' },
  { id: 6, name: 'ביצועים', color: '#059669' },
];

export const initialNotifications: AppNotification[] = [];

export const users: User[] = [
  {
    "id": 1,
    "username": "adir7",
    "display_name": "אדיר מור",
    "name": "אדיר מור",
    "computer_username": "adir7",
    "computerUsername": "adir7",
    "computer_name": "adir7",
    "computerName": "adir7",
    "role": "ADMIN",
    "roleLabel": "מנהל מערכת",
    "email": "adir7@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 2,
    "username": "ron_levi",
    "display_name": "רון לוי",
    "name": "רון לוי",
    "computer_username": "ron_levi",
    "computerUsername": "ron_levi",
    "computer_name": "ron_levi",
    "computerName": "ron_levi",
    "role": "TEAM_LEAD",
    "roleLabel": "ראש צוות",
    "email": "ron_levi@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 3,
    "username": "noa_katz",
    "display_name": "נועה כץ",
    "name": "נועה כץ",
    "computer_username": "noa_katz",
    "computerUsername": "noa_katz",
    "computer_name": "noa_katz",
    "computerName": "noa_katz",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "noa_katz@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 4,
    "username": "itay_mizrahi",
    "display_name": "איתי מזרחי",
    "name": "איתי מזרחי",
    "computer_username": "itay_mizrahi",
    "computerUsername": "itay_mizrahi",
    "computer_name": "itay_mizrahi",
    "computerName": "itay_mizrahi",
    "role": "TEAM_LEAD",
    "roleLabel": "ראש צוות",
    "email": "itay_mizrahi@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 5,
    "username": "maya_avraham",
    "display_name": "מאי אברהם",
    "name": "מאי אברהם",
    "computer_username": "maya_avraham",
    "computerUsername": "maya_avraham",
    "computer_name": "maya_avraham",
    "computerName": "maya_avraham",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "maya_avraham@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 6,
    "username": "tom_ben_david",
    "display_name": "תום בן דוד",
    "name": "תום בן דוד",
    "computer_username": "tom_ben_david",
    "computerUsername": "tom_ben_david",
    "computer_name": "tom_ben_david",
    "computerName": "tom_ben_david",
    "role": "TEAM_LEAD",
    "roleLabel": "ראש צוות",
    "email": "tom_ben_david@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 7,
    "username": "shira_goldstein",
    "display_name": "שירה גולדשטיין",
    "name": "שירה גולדשטיין",
    "computer_username": "shira_goldstein",
    "computerUsername": "shira_goldstein",
    "computer_name": "shira_goldstein",
    "computerName": "shira_goldstein",
    "role": "TEAM_LEAD",
    "roleLabel": "ראש צוות",
    "email": "shira_goldstein@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 8,
    "username": "daniel_cohen",
    "display_name": "דניאל כהן",
    "name": "דניאל כהן",
    "computer_username": "daniel_cohen",
    "computerUsername": "daniel_cohen",
    "computer_name": "daniel_cohen",
    "computerName": "daniel_cohen",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "daniel_cohen@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 9,
    "username": "tamar_shapiro",
    "display_name": "תמר שפירא",
    "name": "תמר שפירא",
    "computer_username": "tamar_shapiro",
    "computerUsername": "tamar_shapiro",
    "computer_name": "tamar_shapiro",
    "computerName": "tamar_shapiro",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "tamar_shapiro@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 10,
    "username": "guy_alon",
    "display_name": "גיא אלון",
    "name": "גיא אלון",
    "computer_username": "guy_alon",
    "computerUsername": "guy_alon",
    "computer_name": "guy_alon",
    "computerName": "guy_alon",
    "role": "TEAM_LEAD",
    "roleLabel": "ראש צוות",
    "email": "guy_alon@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 11,
    "username": "yarden_stern",
    "display_name": "ירדן שטרן",
    "name": "ירדן שטרן",
    "computer_username": "yarden_stern",
    "computerUsername": "yarden_stern",
    "computer_name": "yarden_stern",
    "computerName": "yarden_stern",
    "role": "TEAM_LEAD",
    "roleLabel": "ראש צוות",
    "email": "yarden_stern@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 12,
    "username": "tal_fridman",
    "display_name": "טל פרידמן",
    "name": "טל פרידמן",
    "computer_username": "tal_fridman",
    "computerUsername": "tal_fridman",
    "computer_name": "tal_fridman",
    "computerName": "tal_fridman",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "tal_fridman@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 13,
    "username": "lia_barak",
    "display_name": "ליה ברק",
    "name": "ליה ברק",
    "computer_username": "lia_barak",
    "computerUsername": "lia_barak",
    "computer_name": "lia_barak",
    "computerName": "lia_barak",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "lia_barak@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 14,
    "username": "omer_peretz",
    "display_name": "עומר פרץ",
    "name": "עומר פרץ",
    "computer_username": "omer_peretz",
    "computerUsername": "omer_peretz",
    "computer_name": "omer_peretz",
    "computerName": "omer_peretz",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "omer_peretz@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 15,
    "username": "hila_mor",
    "display_name": "הילה מור",
    "name": "הילה מור",
    "computer_username": "hila_mor",
    "computerUsername": "hila_mor",
    "computer_name": "hila_mor",
    "computerName": "hila_mor",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "hila_mor@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  },
  {
    "id": 16,
    "username": "moran_hadad",
    "display_name": "מורן חדד",
    "name": "מורן חדד",
    "computer_username": "moran_hadad",
    "computerUsername": "moran_hadad",
    "computer_name": "moran_hadad",
    "computerName": "moran_hadad",
    "role": "USER",
    "roleLabel": "חבר צוות",
    "email": "moran_hadad@company.io",
    "created_at": "2026-08-17",
    "is_active": true,
    "isActive": true,
    "version": 1
  }
];

export const initialTeams: Team[] = [
  {
    "id": 1,
    "name": "צוות Core & Infrastructure",
    "description": "פיתוח שירותי ליבה, ביצועים גבוהים, ארכיטקטורה מבוזרת ומיקרו-סרוויסים",
    "color": "#3B82F6",
    "lead_user_id": 2,
    "member_user_ids": [
      1,
      2,
      3,
      5,
      14
    ],
    "created_at": "2026-08-17 17:36:33.271672"
  },
  {
    "id": 2,
    "name": "צוות Frontend & UI Experience",
    "description": "חוויית משתמש מודרנית, Design System, אפליקציות Web וביצועי דפדפן",
    "color": "#8B5CF6",
    "lead_user_id": 4,
    "member_user_ids": [
      1,
      4,
      13,
      8
    ],
    "created_at": "2026-08-17 17:36:33.274654"
  },
  {
    "id": 3,
    "name": "צוות QA, Automation & KVAS",
    "description": "בדיקות אוטומטיות, פרוטוקולי תקשורת, בדיקות אינטגרציה ובדיקות KVAS",
    "color": "#EA580C",
    "lead_user_id": 6,
    "member_user_ids": [
      6,
      15,
      16,
      8
    ],
    "created_at": "2026-08-17 17:36:33.278654"
  },
  {
    "id": 4,
    "name": "צוות Cyber Security & Cloud",
    "description": "אבטחת מידע, סריקות חולשות, ארכיטקטורת Zero-Trust ואישורי תקן",
    "color": "#E11D48",
    "lead_user_id": 7,
    "member_user_ids": [
      1,
      7,
      12,
      5
    ],
    "created_at": "2026-08-17 17:36:33.281655"
  },
  {
    "id": 5,
    "name": "צוות Mobile & Client Apps",
    "description": "פיתוח אפליקציות שטח מובייל (iOS / Android) וממשקים בזמן אמת",
    "color": "#0D9488",
    "lead_user_id": 10,
    "member_user_ids": [
      10,
      8,
      3
    ],
    "created_at": "2026-08-17 17:36:33.285654"
  },
  {
    "id": 6,
    "name": "צוות Data Platform & AI Engine",
    "description": "ניתוח נתונים בזמן אמת, מנועי חיזוי ולמידת מכונה לשיפור תהליכי עבודה",
    "color": "#4F46E5",
    "lead_user_id": 11,
    "member_user_ids": [
      11,
      12,
      9,
      1
    ],
    "created_at": "2026-08-17 17:36:33.288987"
  }
];

export const initialProjects: Project[] = [
  {
    "id": 1,
    "team_id": 1,
    "teamId": 1,
    "name": "NextGen Microservices Engine",
    "key": "CORE",
    "description": "שדרוג מנוע השירותים ל-Event-Driven Architecture עם ביצועי latency של מתחת ל-5ms",
    "color": "#2563eb",
    "created_by": 2,
    "created_at": "2026-08-17 17:36:33.293970",
    "updated_at": "2026-08-17 17:36:33.293970",
    "is_archived": 0,
    "sort_order": 1,
    "version": 1,
    "attachments": []
  },
  {
    "id": 2,
    "team_id": 1,
    "teamId": 1,
    "name": "Kubernetes Cluster 2.0 & Mesh",
    "key": "KUBE",
    "description": "הגדרת קלאסטר הייברידי עם Istio Service Mesh וניהול עומסים אוטומטי",
    "color": "#0284c7",
    "created_by": 5,
    "created_at": "2026-08-17 17:36:33.296987",
    "updated_at": "2026-08-17 17:36:33.296987",
    "is_archived": 0,
    "sort_order": 2,
    "version": 1,
    "attachments": []
  },
  {
    "id": 3,
    "team_id": 2,
    "teamId": 2,
    "name": "Design System & Components 2026",
    "key": "DS",
    "description": "ספריית רכיבים אחידה, נגישות WCAG 2.1 AA ותמיכה מלאה ב-Dark Mode",
    "color": "#7c3aed",
    "created_by": 4,
    "created_at": "2026-08-17 17:36:33.299970",
    "updated_at": "2026-08-17 17:36:33.299970",
    "is_archived": 0,
    "sort_order": 3,
    "version": 1,
    "attachments": []
  },
  {
    "id": 4,
    "team_id": 2,
    "teamId": 2,
    "name": "Real-time Metrics Dashboard",
    "key": "DASH",
    "description": "לוח מדדים חי עם WebSockets וגרפים מבוססי Canvas",
    "color": "#059669",
    "created_by": 8,
    "created_at": "2026-08-17 17:36:33.302996",
    "updated_at": "2026-08-17 17:36:33.302996",
    "is_archived": 0,
    "sort_order": 4,
    "version": 1,
    "attachments": []
  },
  {
    "id": 5,
    "team_id": 3,
    "teamId": 3,
    "name": "KVAS Protocol Integration Suite",
    "key": "KVAS",
    "description": "בדיקות פרוטוקול KVAS מתקדמות, בדיקות חומרה ותקשורת רשת עמוסה",
    "color": "#dc2626",
    "created_by": 6,
    "created_at": "2026-08-17 17:36:33.305434",
    "updated_at": "2026-08-17 17:36:33.305434",
    "is_archived": 0,
    "sort_order": 5,
    "version": 1,
    "attachments": []
  },
  {
    "id": 6,
    "team_id": 3,
    "teamId": 3,
    "name": "End-to-End Playwright Automation",
    "key": "E2E",
    "description": "סט בדיקות E2E רציף ב-CI עם דיווחי וידאו ודוחות איכות שבועיים",
    "color": "#ea580c",
    "created_by": 15,
    "created_at": "2026-08-17 17:36:33.308440",
    "updated_at": "2026-08-17 17:36:33.308440",
    "is_archived": 0,
    "sort_order": 6,
    "version": 1,
    "attachments": []
  },
  {
    "id": 7,
    "team_id": 4,
    "teamId": 4,
    "name": "Zero-Trust Identity & Access",
    "key": "SEC",
    "description": "הטמעת mTLS, בקרת הרשאות RBAC מתקדמת ואימות כפול",
    "color": "#e11d48",
    "created_by": 7,
    "created_at": "2026-08-17 17:36:33.312541",
    "updated_at": "2026-08-17 17:36:33.312541",
    "is_archived": 0,
    "sort_order": 7,
    "version": 1,
    "attachments": []
  },
  {
    "id": 8,
    "team_id": 4,
    "teamId": 4,
    "name": "Vulnerability Hardening Sprint",
    "key": "VULN",
    "description": "תיקון ממצאי סקר סיכונים, שדרוג חבילות קריטיות והצפנת תקשורת",
    "color": "#9333ea",
    "created_by": 12,
    "created_at": "2026-08-17 17:36:33.314523",
    "updated_at": "2026-08-17 17:36:33.314523",
    "is_archived": 0,
    "sort_order": 8,
    "version": 1,
    "attachments": []
  },
  {
    "id": 9,
    "team_id": 5,
    "teamId": 5,
    "name": "Mobile Companion App 3.0",
    "key": "MOB",
    "description": "אפליקציה למכשירים ניידים עם סנכרון Offline מלא ועבודה ללא רשת",
    "color": "#0d9488",
    "created_by": 10,
    "created_at": "2026-08-17 17:36:33.317524",
    "updated_at": "2026-08-17 17:36:33.317524",
    "is_archived": 0,
    "sort_order": 9,
    "version": 1,
    "attachments": []
  },
  {
    "id": 10,
    "team_id": 6,
    "teamId": 6,
    "name": "Predictive Task Workflow Engine",
    "key": "AI",
    "description": "מודל חיזוי צווארי בקבוק וזמני השלמת משימות בהתבסס על היסטוריית ביצועים",
    "color": "#4f46e5",
    "created_by": 11,
    "created_at": "2026-08-17 17:36:33.320900",
    "updated_at": "2026-08-17 17:36:33.320900",
    "is_archived": 0,
    "sort_order": 10,
    "version": 1,
    "attachments": []
  }
];

export const initialColumns: Column[] = [
  {
    "id": 101,
    "project_id": 1,
    "projectId": 1,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 102,
    "project_id": 1,
    "projectId": 1,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 103,
    "project_id": 1,
    "projectId": 1,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 104,
    "project_id": 1,
    "projectId": 1,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 105,
    "project_id": 1,
    "projectId": 1,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 106,
    "project_id": 1,
    "projectId": 1,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 201,
    "project_id": 2,
    "projectId": 2,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 202,
    "project_id": 2,
    "projectId": 2,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 203,
    "project_id": 2,
    "projectId": 2,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 204,
    "project_id": 2,
    "projectId": 2,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 205,
    "project_id": 2,
    "projectId": 2,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 206,
    "project_id": 2,
    "projectId": 2,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 301,
    "project_id": 3,
    "projectId": 3,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 302,
    "project_id": 3,
    "projectId": 3,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 303,
    "project_id": 3,
    "projectId": 3,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 304,
    "project_id": 3,
    "projectId": 3,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 305,
    "project_id": 3,
    "projectId": 3,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 306,
    "project_id": 3,
    "projectId": 3,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 401,
    "project_id": 4,
    "projectId": 4,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 402,
    "project_id": 4,
    "projectId": 4,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 403,
    "project_id": 4,
    "projectId": 4,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 404,
    "project_id": 4,
    "projectId": 4,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 405,
    "project_id": 4,
    "projectId": 4,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 406,
    "project_id": 4,
    "projectId": 4,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 501,
    "project_id": 5,
    "projectId": 5,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 502,
    "project_id": 5,
    "projectId": 5,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 503,
    "project_id": 5,
    "projectId": 5,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 504,
    "project_id": 5,
    "projectId": 5,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 505,
    "project_id": 5,
    "projectId": 5,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 506,
    "project_id": 5,
    "projectId": 5,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 601,
    "project_id": 6,
    "projectId": 6,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 602,
    "project_id": 6,
    "projectId": 6,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 603,
    "project_id": 6,
    "projectId": 6,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 604,
    "project_id": 6,
    "projectId": 6,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 605,
    "project_id": 6,
    "projectId": 6,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 606,
    "project_id": 6,
    "projectId": 6,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 701,
    "project_id": 7,
    "projectId": 7,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 702,
    "project_id": 7,
    "projectId": 7,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 703,
    "project_id": 7,
    "projectId": 7,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 704,
    "project_id": 7,
    "projectId": 7,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 705,
    "project_id": 7,
    "projectId": 7,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 706,
    "project_id": 7,
    "projectId": 7,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 801,
    "project_id": 8,
    "projectId": 8,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 802,
    "project_id": 8,
    "projectId": 8,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 803,
    "project_id": 8,
    "projectId": 8,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 804,
    "project_id": 8,
    "projectId": 8,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 805,
    "project_id": 8,
    "projectId": 8,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 806,
    "project_id": 8,
    "projectId": 8,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 901,
    "project_id": 9,
    "projectId": 9,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 902,
    "project_id": 9,
    "projectId": 9,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 903,
    "project_id": 9,
    "projectId": 9,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 904,
    "project_id": 9,
    "projectId": 9,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 905,
    "project_id": 9,
    "projectId": 9,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 906,
    "project_id": 9,
    "projectId": 9,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  },
  {
    "id": 1001,
    "project_id": 10,
    "projectId": 10,
    "name": "לביצוע",
    "color": "#64748B",
    "sort_order": 1,
    "version": 1
  },
  {
    "id": 1002,
    "project_id": 10,
    "projectId": 10,
    "name": "בדיקות קוואס",
    "color": "#0284C7",
    "sort_order": 2,
    "version": 1
  },
  {
    "id": 1003,
    "project_id": 10,
    "projectId": 10,
    "name": "בדיקות שילובים",
    "color": "#7C3AED",
    "sort_order": 3,
    "version": 1
  },
  {
    "id": 1004,
    "project_id": 10,
    "projectId": 10,
    "name": "הושלם",
    "color": "#16A34A",
    "sort_order": 4,
    "version": 1
  },
  {
    "id": 1005,
    "project_id": 10,
    "projectId": 10,
    "name": "תקלה",
    "color": "#DC2626",
    "sort_order": 5,
    "version": 1
  },
  {
    "id": 1006,
    "project_id": 10,
    "projectId": 10,
    "name": "בוטל",
    "color": "#94A3B8",
    "sort_order": 6,
    "version": 1
  }
];

export const initialTasks: Task[] = [
  {
    "id": 1,
    "project_id": 1,
    "projectId": 1,
    "column_id": 104,
    "columnId": 104,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "CORE-101",
    "jiraKey": "CORE-101",
    "target_version": "אוקטובר",
    "targetVersion": "אוקטובר",
    "title": "הקמת Message Bus מבוזר מבוסס Kafka לשירותי הליבה",
    "description": "הגדרת קלאסטר Kafka עם 3 brokers, יצירת topics ייעודיים לכל שירות, ואימות throughput של מעל 50,000 הודעות/שנייה.",
    "priority": "CRITICAL",
    "status": "הושלם",
    "assignee_id": 2,
    "assigneeId": 2,
    "minion_ids": [
      3
    ],
    "minionIds": [
      3
    ],
    "start_date": "2026-07-30",
    "startDate": "2026-07-30",
    "due_date": "2026-08-19",
    "dueDate": "2026-08-19",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 0,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-07-30 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 1,
        "task_id": 1,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של NextGen Microservices Engine.",
        "created_at": "2026-08-01 17:36:33.325106",
        "at": "2026-08-01 17:36:33.325106",
        "updated_at": "2026-08-01 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 1,
        "task_id": 1,
        "user_id": 2,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הקמת Message Bus מבוזר מבוסס Kafka לשירותי הליבה' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'הקמת Message Bus מבוזר מבוסס Kafka לשירותי הליבה' בסטטוס 'done'",
        "created_at": "2026-07-30 17:36:33.325106"
      }
    ]
  },
  {
    "id": 2,
    "project_id": 1,
    "projectId": 1,
    "column_id": 103,
    "columnId": 103,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "CORE-102",
    "jiraKey": "CORE-102",
    "target_version": "אמצע אוקטובר",
    "targetVersion": "אמצע אוקטובר",
    "title": "אופטימיזציית שאילתות בסיס נתונים ויצירת Indexes מורכבים",
    "description": "הפחתת זמני שליפה בטבלאות המשימות וההיסטוריה מ-180ms לפחות מ-15ms.",
    "priority": "HIGH",
    "status": "בדיקות שילובים",
    "assignee_id": 3,
    "assigneeId": 3,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-07",
    "startDate": "2026-08-07",
    "due_date": "2026-08-23",
    "dueDate": "2026-08-23",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 1,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-07 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 2,
        "task_id": 2,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של NextGen Microservices Engine.",
        "created_at": "2026-08-09 17:36:33.325106",
        "at": "2026-08-09 17:36:33.325106",
        "updated_at": "2026-08-09 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 2,
        "task_id": 2,
        "user_id": 3,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'אופטימיזציית שאילתות בסיס נתונים ויצירת Indexes מורכבים' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'אופטימיזציית שאילתות בסיס נתונים ויצירת Indexes מורכבים' בסטטוס 'integration_testing'",
        "created_at": "2026-08-07 17:36:33.325106"
      }
    ]
  },
  {
    "id": 3,
    "project_id": 1,
    "projectId": 1,
    "column_id": 102,
    "columnId": 102,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "CORE-103",
    "jiraKey": "CORE-103",
    "target_version": "נובמבר",
    "targetVersion": "נובמבר",
    "title": "שדרוג מודל ה-Caching ב-Redis עם פקיעת תוקף חכמה",
    "description": "הטמעת Distributed Cache עבור דשבורדים וטעינת עצי פרויקטים.",
    "priority": "MEDIUM",
    "status": "בדיקות קוואס",
    "assignee_id": 14,
    "assigneeId": 14,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-11",
    "startDate": "2026-08-11",
    "due_date": "2026-08-29",
    "dueDate": "2026-08-29",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 2,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-11 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 3,
        "task_id": 3,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של NextGen Microservices Engine.",
        "created_at": "2026-08-13 17:36:33.325106",
        "at": "2026-08-13 17:36:33.325106",
        "updated_at": "2026-08-13 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 3,
        "task_id": 3,
        "user_id": 2,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'שדרוג מודל ה-Caching ב-Redis עם פקיעת תוקף חכמה' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'שדרוג מודל ה-Caching ב-Redis עם פקיעת תוקף חכמה' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-11 17:36:33.325106"
      }
    ]
  },
  {
    "id": 4,
    "project_id": 1,
    "projectId": 1,
    "column_id": 101,
    "columnId": 101,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "CORE-104",
    "jiraKey": "CORE-104",
    "target_version": "סוף נובמבר",
    "targetVersion": "סוף נובמבר",
    "title": "מימוש מנגנון Circuit Breaker בשירותי ה-API החיצוניים",
    "description": "מניעת cascading failures באמצעות fallback אוטומטי כששירות חיצוני אינו זמין.",
    "priority": "HIGH",
    "status": "לביצוע",
    "assignee_id": 3,
    "assigneeId": 3,
    "minion_ids": [
      2
    ],
    "minionIds": [
      2
    ],
    "start_date": "2026-08-15",
    "startDate": "2026-08-15",
    "due_date": "2026-09-02",
    "dueDate": "2026-09-02",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 3,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-15 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [],
    "history": [
      {
        "id": 4,
        "task_id": 4,
        "user_id": 2,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'מימוש מנגנון Circuit Breaker בשירותי ה-API החיצוניים' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'מימוש מנגנון Circuit Breaker בשירותי ה-API החיצוניים' בסטטוס 'not_started'",
        "created_at": "2026-08-15 17:36:33.325106"
      }
    ]
  },
  {
    "id": 5,
    "project_id": 2,
    "projectId": 2,
    "column_id": 204,
    "columnId": 204,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "KUBE-201",
    "jiraKey": "KUBE-201",
    "target_version": "דצמבר",
    "targetVersion": "דצמבר",
    "title": "הגדרת Helm Charts ו-ArgoCD עבור Continuous Deployment",
    "description": "אוטומציה מלאה של פריסות GitOps לסביבות Staging ו-Production.",
    "priority": "CRITICAL",
    "status": "הושלם",
    "assignee_id": 5,
    "assigneeId": 5,
    "minion_ids": [
      14
    ],
    "minionIds": [
      14
    ],
    "start_date": "2026-08-03",
    "startDate": "2026-08-03",
    "due_date": "2026-08-18",
    "dueDate": "2026-08-18",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 4,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-03 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2
    ],
    "tagIds": [
      2
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 4,
        "task_id": 5,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Kubernetes Cluster 2.0 & Mesh.",
        "created_at": "2026-08-05 17:36:33.325106",
        "at": "2026-08-05 17:36:33.325106",
        "updated_at": "2026-08-05 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 5,
        "task_id": 5,
        "user_id": 5,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הגדרת Helm Charts ו-ArgoCD עבור Continuous Deployment' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'הגדרת Helm Charts ו-ArgoCD עבור Continuous Deployment' בסטטוס 'done'",
        "created_at": "2026-08-03 17:36:33.325106"
      }
    ]
  },
  {
    "id": 6,
    "project_id": 2,
    "projectId": 2,
    "column_id": 203,
    "columnId": 203,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "KUBE-202",
    "jiraKey": "KUBE-202",
    "target_version": "גרסה 2.0",
    "targetVersion": "גרסה 2.0",
    "title": "הטמעת Prometheus ו-Grafana לניטור מדדי מערכת בזמן אמת",
    "description": "לוחות מחוונים למעקב אחר CPU, זיכרון, שגיאות HTTP 5xx ו-API latency.",
    "priority": "HIGH",
    "status": "בדיקות שילובים",
    "assignee_id": 5,
    "assigneeId": 5,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-09",
    "startDate": "2026-08-09",
    "due_date": "2026-08-25",
    "dueDate": "2026-08-25",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 5,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-09 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2
    ],
    "tagIds": [
      2
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 5,
        "task_id": 6,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Kubernetes Cluster 2.0 & Mesh.",
        "created_at": "2026-08-11 17:36:33.325106",
        "at": "2026-08-11 17:36:33.325106",
        "updated_at": "2026-08-11 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 6,
        "task_id": 6,
        "user_id": 5,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הטמעת Prometheus ו-Grafana לניטור מדדי מערכת בזמן אמת' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'הטמעת Prometheus ו-Grafana לניטור מדדי מערכת בזמן אמת' בסטטוס 'integration_testing'",
        "created_at": "2026-08-09 17:36:33.325106"
      }
    ]
  },
  {
    "id": 7,
    "project_id": 2,
    "projectId": 2,
    "column_id": 205,
    "columnId": 205,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "KUBE-203",
    "jiraKey": "KUBE-203",
    "target_version": "גרסה 2.1",
    "targetVersion": "גרסה 2.1",
    "title": "תקלה בזמן Scaling של Pods תחת עומס רשת חריג",
    "description": "זיהוי timeout בעת פתיחת חיבורים חדשים ל-ingress controller בעומס מעל 20K requests.",
    "priority": "CRITICAL",
    "status": "תקלה",
    "assignee_id": 5,
    "assigneeId": 5,
    "minion_ids": [
      14
    ],
    "minionIds": [
      14
    ],
    "start_date": "2026-08-13",
    "startDate": "2026-08-13",
    "due_date": "2026-08-20",
    "dueDate": "2026-08-20",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 6,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-13 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2
    ],
    "tagIds": [
      2
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 6,
        "task_id": 7,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Kubernetes Cluster 2.0 & Mesh.",
        "created_at": "2026-08-15 17:36:33.325106",
        "at": "2026-08-15 17:36:33.325106",
        "updated_at": "2026-08-15 17:36:33.325106",
        "is_edited": false,
        "version": 1
      },
      {
        "id": 7,
        "task_id": 7,
        "user_id": 1,
        "userId": 1,
        "text": "זוהתה חריגה הדורשת התייחסות דחופה של הצוות. פרטים ביומן הבדיקות.",
        "created_at": "2026-08-16 17:36:33.325106",
        "at": "2026-08-16 17:36:33.325106",
        "updated_at": "2026-08-16 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 7,
        "task_id": 7,
        "user_id": 14,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'תקלה בזמן Scaling של Pods תחת עומס רשת חריג' בסטטוס 'issue'",
        "text": "המשימה נוצרה: 'תקלה בזמן Scaling של Pods תחת עומס רשת חריג' בסטטוס 'issue'",
        "created_at": "2026-08-13 17:36:33.325106"
      }
    ]
  },
  {
    "id": 8,
    "project_id": 3,
    "projectId": 3,
    "column_id": 304,
    "columnId": 304,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DS-301",
    "jiraKey": "DS-301",
    "target_version": "גרסה 3.0",
    "targetVersion": "גרסה 3.0",
    "title": "בניית ספריית Buttons, Badges ו-Inputs מודרנית",
    "description": "רכיבי ממשק מונגשים לחלוטין עם RTL וטופוגרפיה מותאמת.",
    "priority": "HIGH",
    "status": "הושלם",
    "assignee_id": 4,
    "assigneeId": 4,
    "minion_ids": [
      13
    ],
    "minionIds": [
      13
    ],
    "start_date": "2026-08-01",
    "startDate": "2026-08-01",
    "due_date": "2026-08-17",
    "dueDate": "2026-08-17",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 7,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-01 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      4
    ],
    "tagIds": [
      1,
      4
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 8,
        "task_id": 8,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Design System & Components 2026.",
        "created_at": "2026-08-03 17:36:33.325106",
        "at": "2026-08-03 17:36:33.325106",
        "updated_at": "2026-08-03 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 8,
        "task_id": 8,
        "user_id": 4,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'בניית ספריית Buttons, Badges ו-Inputs מודרנית' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'בניית ספריית Buttons, Badges ו-Inputs מודרנית' בסטטוס 'done'",
        "created_at": "2026-08-01 17:36:33.325106"
      }
    ]
  },
  {
    "id": 9,
    "project_id": 3,
    "projectId": 3,
    "column_id": 304,
    "columnId": 304,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DS-302",
    "jiraKey": "DS-302",
    "target_version": "אוקטובר",
    "targetVersion": "אוקטובר",
    "title": "פיתוח רכיב תרשים גאנט (Gantt Chart) אינטראקטיבי",
    "description": "תצוגת ציר זמן רציפה עם קיבוץ לפרויקטים וסרגל התקדמות חי.",
    "priority": "CRITICAL",
    "status": "הושלם",
    "assignee_id": 1,
    "assigneeId": 1,
    "minion_ids": [
      4
    ],
    "minionIds": [
      4
    ],
    "start_date": "2026-08-12",
    "startDate": "2026-08-12",
    "due_date": "2026-08-18",
    "dueDate": "2026-08-18",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 8,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-12 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      4
    ],
    "tagIds": [
      1,
      4
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 9,
        "task_id": 9,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Design System & Components 2026.",
        "created_at": "2026-08-14 17:36:33.325106",
        "at": "2026-08-14 17:36:33.325106",
        "updated_at": "2026-08-14 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 9,
        "task_id": 9,
        "user_id": 4,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'פיתוח רכיב תרשים גאנט (Gantt Chart) אינטראקטיבי' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'פיתוח רכיב תרשים גאנט (Gantt Chart) אינטראקטיבי' בסטטוס 'done'",
        "created_at": "2026-08-12 17:36:33.325106"
      }
    ]
  },
  {
    "id": 10,
    "project_id": 3,
    "projectId": 3,
    "column_id": 303,
    "columnId": 303,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DS-303",
    "jiraKey": "DS-303",
    "target_version": "אמצע אוקטובר",
    "targetVersion": "אמצע אוקטובר",
    "title": "הטמעת עיצוב מצב כהה (Dark Theme) אחיד לכל המסכים",
    "description": "טוקני צבע CSS מוגדרים מראש לכל שכבות הממשק והכרטיסים.",
    "priority": "MEDIUM",
    "status": "בדיקות שילובים",
    "assignee_id": 13,
    "assigneeId": 13,
    "minion_ids": [
      8
    ],
    "minionIds": [
      8
    ],
    "start_date": "2026-08-10",
    "startDate": "2026-08-10",
    "due_date": "2026-08-27",
    "dueDate": "2026-08-27",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 9,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-10 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      4
    ],
    "tagIds": [
      1,
      4
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 10,
        "task_id": 10,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Design System & Components 2026.",
        "created_at": "2026-08-12 17:36:33.325106",
        "at": "2026-08-12 17:36:33.325106",
        "updated_at": "2026-08-12 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 10,
        "task_id": 10,
        "user_id": 13,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הטמעת עיצוב מצב כהה (Dark Theme) אחיד לכל המסכים' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'הטמעת עיצוב מצב כהה (Dark Theme) אחיד לכל המסכים' בסטטוס 'integration_testing'",
        "created_at": "2026-08-10 17:36:33.325106"
      }
    ]
  },
  {
    "id": 11,
    "project_id": 4,
    "projectId": 4,
    "column_id": 402,
    "columnId": 402,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DASH-401",
    "jiraKey": "DASH-401",
    "target_version": "נובמבר",
    "targetVersion": "נובמבר",
    "title": "חיבור ערוץ WebSockets למסכי Kanban לעדכון בזמן אמת",
    "description": "סנכרון מיידי של גרירת משימות בין משתמשים שונים המחוברים לאותו לוח.",
    "priority": "CRITICAL",
    "status": "בדיקות קוואס",
    "assignee_id": 1,
    "assigneeId": 1,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-08",
    "startDate": "2026-08-08",
    "due_date": "2026-08-24",
    "dueDate": "2026-08-24",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 10,
    "is_archived": 1,
    "version": 1,
    "created_at": "2026-08-08 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      6
    ],
    "tagIds": [
      1,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 11,
        "task_id": 11,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Real-time Metrics Dashboard.",
        "created_at": "2026-08-10 17:36:33.325106",
        "at": "2026-08-10 17:36:33.325106",
        "updated_at": "2026-08-10 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 11,
        "task_id": 11,
        "user_id": 8,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'חיבור ערוץ WebSockets למסכי Kanban לעדכון בזמן אמת' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'חיבור ערוץ WebSockets למסכי Kanban לעדכון בזמן אמת' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-08 17:36:33.325106"
      },
      {
        "id": 42,
        "task_id": 11,
        "user_id": 1,
        "action": "deleted",
        "old_value": "חיבור ערוץ WebSockets למסכי Kanban לעדכון בזמן אמת",
        "new_value": "המשימה נמחקה (Soft Delete)",
        "text": "המשימה נמחקה (Soft Delete)",
        "created_at": "2026-08-17 18:24:03.412244"
      }
    ]
  },
  {
    "id": 12,
    "project_id": 4,
    "projectId": 4,
    "column_id": 404,
    "columnId": 404,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DASH-402",
    "jiraKey": "DASH-402",
    "target_version": "סוף נובמבר",
    "targetVersion": "סוף נובמבר",
    "title": "ייצוא נתוני משימות ודוחות התקדמות ל-Excel עם עיצוב מותאם",
    "description": "יצירת קבצי .xlsx מעוצבים עם כותרות צבעוניות וסיכום סטטיסטי.",
    "priority": "HIGH",
    "status": "הושלם",
    "assignee_id": 8,
    "assigneeId": 8,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-05",
    "startDate": "2026-08-05",
    "due_date": "2026-08-19",
    "dueDate": "2026-08-19",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 11,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-05 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      6
    ],
    "tagIds": [
      1,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 12,
        "task_id": 12,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Real-time Metrics Dashboard.",
        "created_at": "2026-08-07 17:36:33.325106",
        "at": "2026-08-07 17:36:33.325106",
        "updated_at": "2026-08-07 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 12,
        "task_id": 12,
        "user_id": 8,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'ייצוא נתוני משימות ודוחות התקדמות ל-Excel עם עיצוב מותאם' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'ייצוא נתוני משימות ודוחות התקדמות ל-Excel עם עיצוב מותאם' בסטטוס 'done'",
        "created_at": "2026-08-05 17:36:33.325106"
      }
    ]
  },
  {
    "id": 13,
    "project_id": 5,
    "projectId": 5,
    "column_id": 502,
    "columnId": 502,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "KVAS-501",
    "jiraKey": "KVAS-501",
    "target_version": "דצמבר",
    "targetVersion": "דצמבר",
    "title": "אינטגרציה עם בקר KVAS לבדיקות רשת CAN ושליחת פקודות",
    "description": "ביצוע בדיקות KVAS בעוצמות שונות ומדידת איבודי חבילות תחת עומסי שיא.",
    "priority": "CRITICAL",
    "status": "בדיקות קוואס",
    "assignee_id": 6,
    "assigneeId": 6,
    "minion_ids": [
      15
    ],
    "minionIds": [
      15
    ],
    "start_date": "2026-08-06",
    "startDate": "2026-08-06",
    "due_date": "2026-08-26",
    "dueDate": "2026-08-26",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 12,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-06 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 13,
        "task_id": 13,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של KVAS Protocol Integration Suite.",
        "created_at": "2026-08-08 17:36:33.325106",
        "at": "2026-08-08 17:36:33.325106",
        "updated_at": "2026-08-08 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 13,
        "task_id": 13,
        "user_id": 6,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'אינטגרציה עם בקר KVAS לבדיקות רשת CAN ושליחת פקודות' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'אינטגרציה עם בקר KVAS לבדיקות רשת CAN ושליחת פקודות' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-06 17:36:33.325106"
      }
    ]
  },
  {
    "id": 14,
    "project_id": 5,
    "projectId": 5,
    "column_id": 503,
    "columnId": 503,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "KVAS-502",
    "jiraKey": "KVAS-502",
    "target_version": "גרסה 2.0",
    "targetVersion": "גרסה 2.0",
    "title": "סוויטת בדיקות פרוטוקול KVAS בעבודה במקביל עם 8 ערוצים",
    "description": "וידוא יציבות של multi-channel communication ללא דליפות זיכרון.",
    "priority": "HIGH",
    "status": "בדיקות שילובים",
    "assignee_id": 15,
    "assigneeId": 15,
    "minion_ids": [
      16
    ],
    "minionIds": [
      16
    ],
    "start_date": "2026-08-09",
    "startDate": "2026-08-09",
    "due_date": "2026-08-31",
    "dueDate": "2026-08-31",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 13,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-09 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 14,
        "task_id": 14,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של KVAS Protocol Integration Suite.",
        "created_at": "2026-08-11 17:36:33.325106",
        "at": "2026-08-11 17:36:33.325106",
        "updated_at": "2026-08-11 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 14,
        "task_id": 14,
        "user_id": 15,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'סוויטת בדיקות פרוטוקול KVAS בעבודה במקביל עם 8 ערוצים' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'סוויטת בדיקות פרוטוקול KVAS בעבודה במקביל עם 8 ערוצים' בסטטוס 'integration_testing'",
        "created_at": "2026-08-09 17:36:33.325106"
      }
    ]
  },
  {
    "id": 15,
    "project_id": 5,
    "projectId": 5,
    "column_id": 505,
    "columnId": 505,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "KVAS-503",
    "jiraKey": "KVAS-503",
    "target_version": "גרסה 2.1",
    "targetVersion": "גרסה 2.1",
    "title": "תקלה בסנכרון שעונים בין בקרי KVAS לקונטרולר הראשי",
    "description": "הפרש של 42 מילי-שניות בזיהוי אירועים הדורש תיקון אלגוריתם ה-NTP הפנימי.",
    "priority": "CRITICAL",
    "status": "תקלה",
    "assignee_id": 6,
    "assigneeId": 6,
    "minion_ids": [
      15
    ],
    "minionIds": [
      15
    ],
    "start_date": "2026-08-14",
    "startDate": "2026-08-14",
    "due_date": "2026-08-19",
    "dueDate": "2026-08-19",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 14,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-14 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 15,
        "task_id": 15,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של KVAS Protocol Integration Suite.",
        "created_at": "2026-08-16 17:36:33.325106",
        "at": "2026-08-16 17:36:33.325106",
        "updated_at": "2026-08-16 17:36:33.325106",
        "is_edited": false,
        "version": 1
      },
      {
        "id": 16,
        "task_id": 15,
        "user_id": 1,
        "userId": 1,
        "text": "זוהתה חריגה הדורשת התייחסות דחופה של הצוות. פרטים ביומן הבדיקות.",
        "created_at": "2026-08-17 17:36:33.325106",
        "at": "2026-08-17 17:36:33.325106",
        "updated_at": "2026-08-17 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 15,
        "task_id": 15,
        "user_id": 16,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'תקלה בסנכרון שעונים בין בקרי KVAS לקונטרולר הראשי' בסטטוס 'issue'",
        "text": "המשימה נוצרה: 'תקלה בסנכרון שעונים בין בקרי KVAS לקונטרולר הראשי' בסטטוס 'issue'",
        "created_at": "2026-08-14 17:36:33.325106"
      }
    ]
  },
  {
    "id": 16,
    "project_id": 6,
    "projectId": 6,
    "column_id": 604,
    "columnId": 604,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "E2E-601",
    "jiraKey": "E2E-601",
    "target_version": "גרסה 3.0",
    "targetVersion": "גרסה 3.0",
    "title": "הקמת סוויטת בדיקות Playwright לכל מסכי המערכת",
    "description": "כיסוי של 95% מתרחישי ה-User Flows: פתיחת משימות, גרירה, הוספת קבצים והערות.",
    "priority": "HIGH",
    "status": "הושלם",
    "assignee_id": 15,
    "assigneeId": 15,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-02",
    "startDate": "2026-08-02",
    "due_date": "2026-08-17",
    "dueDate": "2026-08-17",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 15,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-02 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 17,
        "task_id": 16,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של End-to-End Playwright Automation.",
        "created_at": "2026-08-04 17:36:33.325106",
        "at": "2026-08-04 17:36:33.325106",
        "updated_at": "2026-08-04 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 16,
        "task_id": 16,
        "user_id": 15,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הקמת סוויטת בדיקות Playwright לכל מסכי המערכת' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'הקמת סוויטת בדיקות Playwright לכל מסכי המערכת' בסטטוס 'done'",
        "created_at": "2026-08-02 17:36:33.325106"
      }
    ]
  },
  {
    "id": 17,
    "project_id": 6,
    "projectId": 6,
    "column_id": 601,
    "columnId": 601,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "E2E-602",
    "jiraKey": "E2E-602",
    "target_version": "אוקטובר",
    "targetVersion": "אוקטובר",
    "title": "הטמעת בדיקות עומסים באמצעות k6 עבור API Tasks",
    "description": "סימולציה של 500 משתמשים במקביל המבצעים שאילתות ועדכוני סטטוס.",
    "priority": "MEDIUM",
    "status": "לביצוע",
    "assignee_id": 16,
    "assigneeId": 16,
    "minion_ids": [
      8
    ],
    "minionIds": [
      8
    ],
    "start_date": "2026-08-16",
    "startDate": "2026-08-16",
    "due_date": "2026-09-06",
    "dueDate": "2026-09-06",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 16,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-16 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [],
    "history": [
      {
        "id": 17,
        "task_id": 17,
        "user_id": 16,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הטמעת בדיקות עומסים באמצעות k6 עבור API Tasks' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'הטמעת בדיקות עומסים באמצעות k6 עבור API Tasks' בסטטוס 'not_started'",
        "created_at": "2026-08-16 17:36:33.325106"
      }
    ]
  },
  {
    "id": 18,
    "project_id": 7,
    "projectId": 7,
    "column_id": 704,
    "columnId": 704,
    "team_id": 4,
    "teamId": 4,
    "jira_key": "SEC-701",
    "jiraKey": "SEC-701",
    "target_version": "אמצע אוקטובר",
    "targetVersion": "אמצע אוקטובר",
    "title": "הטמעת ארכיטקטורת Zero-Trust ואימות mTLS בין כל השירותים",
    "description": "הנפקת תעודות x509 אוטומטית לכל pod ואימות הדדי של כל קריאת רשת.",
    "priority": "CRITICAL",
    "status": "הושלם",
    "assignee_id": 7,
    "assigneeId": 7,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-07-28",
    "startDate": "2026-07-28",
    "due_date": "2026-08-18",
    "dueDate": "2026-08-18",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 17,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-07-28 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      5
    ],
    "tagIds": [
      5
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 18,
        "task_id": 18,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Zero-Trust Identity & Access.",
        "created_at": "2026-07-30 17:36:33.325106",
        "at": "2026-07-30 17:36:33.325106",
        "updated_at": "2026-07-30 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 18,
        "task_id": 18,
        "user_id": 7,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הטמעת ארכיטקטורת Zero-Trust ואימות mTLS בין כל השירותים' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'הטמעת ארכיטקטורת Zero-Trust ואימות mTLS בין כל השירותים' בסטטוס 'done'",
        "created_at": "2026-07-28 17:36:33.325106"
      }
    ]
  },
  {
    "id": 19,
    "project_id": 7,
    "projectId": 7,
    "column_id": 702,
    "columnId": 702,
    "team_id": 4,
    "teamId": 4,
    "jira_key": "SEC-702",
    "jiraKey": "SEC-702",
    "target_version": "נובמבר",
    "targetVersion": "נובמבר",
    "title": "הגדרת מנגנון אימות דו-שלבי (2FA) וסנכרון עם LDAP ארגוני",
    "description": "תמיכה ב-TOTP (Google Authenticator) ואינטגרציה ל-Active Directory.",
    "priority": "HIGH",
    "status": "בדיקות קוואס",
    "assignee_id": 7,
    "assigneeId": 7,
    "minion_ids": [
      12
    ],
    "minionIds": [
      12
    ],
    "start_date": "2026-08-11",
    "startDate": "2026-08-11",
    "due_date": "2026-09-01",
    "dueDate": "2026-09-01",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 18,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-11 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      5
    ],
    "tagIds": [
      5
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 19,
        "task_id": 19,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Zero-Trust Identity & Access.",
        "created_at": "2026-08-13 17:36:33.325106",
        "at": "2026-08-13 17:36:33.325106",
        "updated_at": "2026-08-13 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 19,
        "task_id": 19,
        "user_id": 7,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הגדרת מנגנון אימות דו-שלבי (2FA) וסנכרון עם LDAP ארגוני' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'הגדרת מנגנון אימות דו-שלבי (2FA) וסנכרון עם LDAP ארגוני' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-11 17:36:33.325106"
      }
    ]
  },
  {
    "id": 20,
    "project_id": 8,
    "projectId": 8,
    "column_id": 804,
    "columnId": 804,
    "team_id": 4,
    "teamId": 4,
    "jira_key": "VULN-801",
    "jiraKey": "VULN-801",
    "target_version": "סוף נובמבר",
    "targetVersion": "סוף נובמבר",
    "title": "סגירת חולשות אבטחה בעקבות סריקת Snyk ו-Trivy",
    "description": "שדרוג ספריות פייתון ו-npm לרמות גרסה בטוחות ללא CVEs פתוחים.",
    "priority": "CRITICAL",
    "status": "הושלם",
    "assignee_id": 12,
    "assigneeId": 12,
    "minion_ids": [
      3
    ],
    "minionIds": [
      3
    ],
    "start_date": "2026-08-07",
    "startDate": "2026-08-07",
    "due_date": "2026-08-18",
    "dueDate": "2026-08-18",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 19,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-07 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      5
    ],
    "tagIds": [
      5
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 20,
        "task_id": 20,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Vulnerability Hardening Sprint.",
        "created_at": "2026-08-09 17:36:33.325106",
        "at": "2026-08-09 17:36:33.325106",
        "updated_at": "2026-08-09 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 20,
        "task_id": 20,
        "user_id": 12,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'סגירת חולשות אבטחה בעקבות סריקת Snyk ו-Trivy' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'סגירת חולשות אבטחה בעקבות סריקת Snyk ו-Trivy' בסטטוס 'done'",
        "created_at": "2026-08-07 17:36:33.325106"
      }
    ]
  },
  {
    "id": 21,
    "project_id": 9,
    "projectId": 9,
    "column_id": 903,
    "columnId": 903,
    "team_id": 5,
    "teamId": 5,
    "jira_key": "MOB-901",
    "jiraKey": "MOB-901",
    "target_version": "דצמבר",
    "targetVersion": "דצמבר",
    "title": "פיתוח מסך Kanban נייד מותאם למסכי מגע בטאבלטים וטלפונים",
    "description": "תמיכה במחוות מגע (Touch Gestures), החלקה בין עמודות וגרירה חלקה.",
    "priority": "HIGH",
    "status": "בדיקות שילובים",
    "assignee_id": 10,
    "assigneeId": 10,
    "minion_ids": [
      8
    ],
    "minionIds": [
      8
    ],
    "start_date": "2026-08-05",
    "startDate": "2026-08-05",
    "due_date": "2026-08-25",
    "dueDate": "2026-08-25",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 20,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-05 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1
    ],
    "tagIds": [
      1
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 21,
        "task_id": 21,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Mobile Companion App 3.0.",
        "created_at": "2026-08-07 17:36:33.325106",
        "at": "2026-08-07 17:36:33.325106",
        "updated_at": "2026-08-07 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 21,
        "task_id": 21,
        "user_id": 10,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'פיתוח מסך Kanban נייד מותאם למסכי מגע בטאבלטים וטלפונים' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'פיתוח מסך Kanban נייד מותאם למסכי מגע בטאבלטים וטלפונים' בסטטוס 'integration_testing'",
        "created_at": "2026-08-05 17:36:33.325106"
      }
    ]
  },
  {
    "id": 22,
    "project_id": 9,
    "projectId": 9,
    "column_id": 902,
    "columnId": 902,
    "team_id": 5,
    "teamId": 5,
    "jira_key": "MOB-902",
    "jiraKey": "MOB-902",
    "target_version": "גרסה 2.0",
    "targetVersion": "גרסה 2.0",
    "title": "סנכרון Offline-First ואחסון מקומי ב-IndexedDB",
    "description": "אפשרות לעדכן משימות ללא חיבור אינטרנט וסנכרון אוטומטי בחזרה לרשת.",
    "priority": "CRITICAL",
    "status": "בדיקות קוואס",
    "assignee_id": 10,
    "assigneeId": 10,
    "minion_ids": [
      3
    ],
    "minionIds": [
      3
    ],
    "start_date": "2026-08-10",
    "startDate": "2026-08-10",
    "due_date": "2026-08-31",
    "dueDate": "2026-08-31",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 21,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-10 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1
    ],
    "tagIds": [
      1
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 22,
        "task_id": 22,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Mobile Companion App 3.0.",
        "created_at": "2026-08-12 17:36:33.325106",
        "at": "2026-08-12 17:36:33.325106",
        "updated_at": "2026-08-12 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 22,
        "task_id": 22,
        "user_id": 10,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'סנכרון Offline-First ואחסון מקומי ב-IndexedDB' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'סנכרון Offline-First ואחסון מקומי ב-IndexedDB' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-10 17:36:33.325106"
      }
    ]
  },
  {
    "id": 23,
    "project_id": 10,
    "projectId": 10,
    "column_id": 1002,
    "columnId": 1002,
    "team_id": 6,
    "teamId": 6,
    "jira_key": "AI-1001",
    "jiraKey": "AI-1001",
    "target_version": "גרסה 2.1",
    "targetVersion": "גרסה 2.1",
    "title": "אימון מודל חיזוי להערכת זמני השלמת משימות וסיכוני צוואר בקבוק",
    "description": "אלגוריתם ML המנתח עומסי עבודה של צוותים ומתריע על עיכובים צפויים בלוח הזמנים.",
    "priority": "HIGH",
    "status": "בדיקות קוואס",
    "assignee_id": 11,
    "assigneeId": 11,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-08",
    "startDate": "2026-08-08",
    "due_date": "2026-09-04",
    "dueDate": "2026-09-04",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 22,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-08 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 23,
        "task_id": 23,
        "user_id": 1,
        "userId": 1,
        "text": "התקדמות טובה במשימה זו. נבדק בהצלחה בסביבת האינטגרציה של Predictive Task Workflow Engine.",
        "created_at": "2026-08-10 17:36:33.325106",
        "at": "2026-08-10 17:36:33.325106",
        "updated_at": "2026-08-10 17:36:33.325106",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 23,
        "task_id": 23,
        "user_id": 11,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'אימון מודל חיזוי להערכת זמני השלמת משימות וסיכוני צוואר בקבוק' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'אימון מודל חיזוי להערכת זמני השלמת משימות וסיכוני צוואר בקבוק' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-08 17:36:33.325106"
      }
    ]
  },
  {
    "id": 24,
    "project_id": 10,
    "projectId": 10,
    "column_id": 1001,
    "columnId": 1001,
    "team_id": 6,
    "teamId": 6,
    "jira_key": "AI-1002",
    "jiraKey": "AI-1002",
    "target_version": "גרסה 3.0",
    "targetVersion": "גרסה 3.0",
    "title": "בניית Data Pipeline לניתוח ביצועי צוותים בזמן אמת",
    "description": "צינור נתונים המעבד אירועי שינוי סטטוסים ומייצר מטריקות Velocity ו-Lead Time.",
    "priority": "MEDIUM",
    "status": "לביצוע",
    "assignee_id": 11,
    "assigneeId": 11,
    "minion_ids": [
      9
    ],
    "minionIds": [
      9
    ],
    "start_date": "2026-08-14",
    "startDate": "2026-08-14",
    "due_date": "2026-09-11",
    "dueDate": "2026-09-11",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 23,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-14 17:36:33.325106",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [],
    "history": [
      {
        "id": 24,
        "task_id": 24,
        "user_id": 11,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'בניית Data Pipeline לניתוח ביצועי צוותים בזמן אמת' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'בניית Data Pipeline לניתוח ביצועי צוותים בזמן אמת' בסטטוס 'not_started'",
        "created_at": "2026-08-14 17:36:33.325106"
      }
    ]
  },
  {
    "id": 25,
    "project_id": 1,
    "projectId": 1,
    "column_id": 102,
    "columnId": 102,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "CORE-105",
    "jiraKey": "CORE-105",
    "target_version": "אוקטובר",
    "targetVersion": "אוקטובר",
    "title": "מיגרציה של מסד הנתונים מ-v1 ל-v2 ללא השבתת שירות",
    "description": "ביצוע Blue/Green Database Migration עם Shadow Writing לטבלאות החדשות.",
    "priority": "CRITICAL",
    "status": "בדיקות קוואס",
    "assignee_id": 2,
    "assigneeId": 2,
    "minion_ids": [
      3
    ],
    "minionIds": [
      3
    ],
    "start_date": "2026-08-16",
    "startDate": "2026-08-16",
    "due_date": "2026-08-31",
    "dueDate": "2026-08-31",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 39,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-16 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 24,
        "task_id": 25,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-17 17:36:46.630830",
        "at": "2026-08-17 17:36:46.630830",
        "updated_at": "2026-08-17 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 25,
        "task_id": 25,
        "user_id": 2,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'מיגרציה של מסד הנתונים מ-v1 ל-v2 ללא השבתת שירות' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'מיגרציה של מסד הנתונים מ-v1 ל-v2 ללא השבתת שירות' בסטטוס 'not_started'",
        "created_at": "2026-08-16 17:36:46.630830"
      },
      {
        "id": 41,
        "task_id": 25,
        "user_id": 1,
        "action": "status_changed",
        "old_value": "טרם התחיל",
        "new_value": "בדיקות קוואס",
        "text": "בדיקות קוואס",
        "created_at": "2026-08-17 18:03:08.751565"
      }
    ]
  },
  {
    "id": 26,
    "project_id": 1,
    "projectId": 1,
    "column_id": 103,
    "columnId": 103,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "CORE-106",
    "jiraKey": "CORE-106",
    "target_version": "אמצע אוקטובר",
    "targetVersion": "אמצע אוקטובר",
    "title": "הטמעת אלגוריתם Rate Limiting דינמי לפי Token Bucket",
    "description": "הגנה מפני התקפות DoS והצפת בקשות על נקודות הקצה של ה-API.",
    "priority": "MEDIUM",
    "status": "בדיקות שילובים",
    "assignee_id": 3,
    "assigneeId": 3,
    "minion_ids": [
      14
    ],
    "minionIds": [
      14
    ],
    "start_date": "2026-08-10",
    "startDate": "2026-08-10",
    "due_date": "2026-08-22",
    "dueDate": "2026-08-22",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 25,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-10 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 25,
        "task_id": 26,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-11 17:36:46.630830",
        "at": "2026-08-11 17:36:46.630830",
        "updated_at": "2026-08-11 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 26,
        "task_id": 26,
        "user_id": 3,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הטמעת אלגוריתם Rate Limiting דינמי לפי Token Bucket' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'הטמעת אלגוריתם Rate Limiting דינמי לפי Token Bucket' בסטטוס 'integration_testing'",
        "created_at": "2026-08-10 17:36:46.630830"
      }
    ]
  },
  {
    "id": 27,
    "project_id": 2,
    "projectId": 2,
    "column_id": 202,
    "columnId": 202,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "KUBE-204",
    "jiraKey": "KUBE-204",
    "target_version": "נובמבר",
    "targetVersion": "נובמבר",
    "title": "בדיקת DR (Disaster Recovery) וגיבוי אוטומטי ל-S3",
    "description": "סימולציית שחזור קלאסטר מלא מגיבוי Velero תוך פחות מ-15 דקות.",
    "priority": "HIGH",
    "status": "בדיקות קוואס",
    "assignee_id": 5,
    "assigneeId": 5,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-12",
    "startDate": "2026-08-12",
    "due_date": "2026-08-26",
    "dueDate": "2026-08-26",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 26,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-12 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2
    ],
    "tagIds": [
      2
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 26,
        "task_id": 27,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-13 17:36:46.630830",
        "at": "2026-08-13 17:36:46.630830",
        "updated_at": "2026-08-13 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 27,
        "task_id": 27,
        "user_id": 5,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'בדיקת DR (Disaster Recovery) וגיבוי אוטומטי ל-S3' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'בדיקת DR (Disaster Recovery) וגיבוי אוטומטי ל-S3' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-12 17:36:46.630830"
      }
    ]
  },
  {
    "id": 28,
    "project_id": 2,
    "projectId": 2,
    "column_id": 204,
    "columnId": 204,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "KUBE-205",
    "jiraKey": "KUBE-205",
    "target_version": "סוף נובמבר",
    "targetVersion": "סוף נובמבר",
    "title": "הגדרת Network Policies לבידוד תעבורת Pods בין שירותים",
    "description": "מניעת גישה ישירה לשירותי בסיס הנתונים מ-Pods שאינם מורשים.",
    "priority": "MEDIUM",
    "status": "הושלם",
    "assignee_id": 14,
    "assigneeId": 14,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-05",
    "startDate": "2026-08-05",
    "due_date": "2026-08-18",
    "dueDate": "2026-08-18",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 27,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-05 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2
    ],
    "tagIds": [
      2
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 27,
        "task_id": 28,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-06 17:36:46.630830",
        "at": "2026-08-06 17:36:46.630830",
        "updated_at": "2026-08-06 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 28,
        "task_id": 28,
        "user_id": 14,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הגדרת Network Policies לבידוד תעבורת Pods בין שירותים' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'הגדרת Network Policies לבידוד תעבורת Pods בין שירותים' בסטטוס 'done'",
        "created_at": "2026-08-05 17:36:46.630830"
      }
    ]
  },
  {
    "id": 29,
    "project_id": 3,
    "projectId": 3,
    "column_id": 304,
    "columnId": 304,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DS-304",
    "jiraKey": "DS-304",
    "target_version": "דצמבר",
    "targetVersion": "דצמבר",
    "title": "יצירת Theme Switcher עם שמירת העדפות צבעים מקומית",
    "description": "החלפה חלקה בין Dark Mode ל-Light Mode עם טעינה מוקדמת.",
    "priority": "LOW",
    "status": "הושלם",
    "assignee_id": 13,
    "assigneeId": 13,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-07",
    "startDate": "2026-08-07",
    "due_date": "2026-08-17",
    "dueDate": "2026-08-17",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 28,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-07 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      4
    ],
    "tagIds": [
      1,
      4
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 28,
        "task_id": 29,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-08 17:36:46.630830",
        "at": "2026-08-08 17:36:46.630830",
        "updated_at": "2026-08-08 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 29,
        "task_id": 29,
        "user_id": 13,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'יצירת Theme Switcher עם שמירת העדפות צבעים מקומית' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'יצירת Theme Switcher עם שמירת העדפות צבעים מקומית' בסטטוס 'done'",
        "created_at": "2026-08-07 17:36:46.630830"
      }
    ]
  },
  {
    "id": 30,
    "project_id": 3,
    "projectId": 3,
    "column_id": 303,
    "columnId": 303,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DS-305",
    "jiraKey": "DS-305",
    "target_version": "גרסה 2.0",
    "targetVersion": "גרסה 2.0",
    "title": "הנגשת לוח ה-Kanban לקוראי מסך וניווט מקלדת מלא",
    "description": "תמיכה במקשי חיצים, Space/Enter לגרירת משימות ותגי ARIA מלאים.",
    "priority": "HIGH",
    "status": "בדיקות שילובים",
    "assignee_id": 4,
    "assigneeId": 4,
    "minion_ids": [
      13
    ],
    "minionIds": [
      13
    ],
    "start_date": "2026-08-11",
    "startDate": "2026-08-11",
    "due_date": "2026-08-28",
    "dueDate": "2026-08-28",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 29,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-11 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      4
    ],
    "tagIds": [
      1,
      4
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 29,
        "task_id": 30,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-12 17:36:46.630830",
        "at": "2026-08-12 17:36:46.630830",
        "updated_at": "2026-08-12 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 30,
        "task_id": 30,
        "user_id": 4,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הנגשת לוח ה-Kanban לקוראי מסך וניווט מקלדת מלא' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'הנגשת לוח ה-Kanban לקוראי מסך וניווט מקלדת מלא' בסטטוס 'integration_testing'",
        "created_at": "2026-08-11 17:36:46.630830"
      }
    ]
  },
  {
    "id": 31,
    "project_id": 4,
    "projectId": 4,
    "column_id": 402,
    "columnId": 402,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DASH-403",
    "jiraKey": "DASH-403",
    "target_version": "גרסה 2.1",
    "targetVersion": "גרסה 2.1",
    "title": "לוח מדדי ביצועים שבועי למנהלי צוותים (Team Velocity)",
    "description": "גרף Burndown וניתוח תפוקת משימות לפי חברי צוות.",
    "priority": "HIGH",
    "status": "בדיקות קוואס",
    "assignee_id": 8,
    "assigneeId": 8,
    "minion_ids": [
      9
    ],
    "minionIds": [
      9
    ],
    "start_date": "2026-08-09",
    "startDate": "2026-08-09",
    "due_date": "2026-08-23",
    "dueDate": "2026-08-23",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 30,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-09 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      6
    ],
    "tagIds": [
      1,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 30,
        "task_id": 31,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-10 17:36:46.630830",
        "at": "2026-08-10 17:36:46.630830",
        "updated_at": "2026-08-10 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 31,
        "task_id": 31,
        "user_id": 8,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'לוח מדדי ביצועים שבועי למנהלי צוותים (Team Velocity)' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'לוח מדדי ביצועים שבועי למנהלי צוותים (Team Velocity)' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-09 17:36:46.630830"
      }
    ]
  },
  {
    "id": 32,
    "project_id": 4,
    "projectId": 4,
    "column_id": 401,
    "columnId": 401,
    "team_id": 2,
    "teamId": 2,
    "jira_key": "DASH-404",
    "jiraKey": "DASH-404",
    "target_version": "גרסה 3.0",
    "targetVersion": "גרסה 3.0",
    "title": "התראות פופ-אפ בזמן אמת על תיוג משתמשים בהערות",
    "description": "שליחת Toast Notification קופץ כאשר משתמש מוזכר עם @ בהערה.",
    "priority": "MEDIUM",
    "status": "לביצוע",
    "assignee_id": 8,
    "assigneeId": 8,
    "minion_ids": [
      4
    ],
    "minionIds": [
      4
    ],
    "start_date": "2026-08-15",
    "startDate": "2026-08-15",
    "due_date": "2026-09-01",
    "dueDate": "2026-09-01",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 31,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-15 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1,
      6
    ],
    "tagIds": [
      1,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 31,
        "task_id": 32,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-16 17:36:46.630830",
        "at": "2026-08-16 17:36:46.630830",
        "updated_at": "2026-08-16 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 32,
        "task_id": 32,
        "user_id": 8,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'התראות פופ-אפ בזמן אמת על תיוג משתמשים בהערות' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'התראות פופ-אפ בזמן אמת על תיוג משתמשים בהערות' בסטטוס 'not_started'",
        "created_at": "2026-08-15 17:36:46.630830"
      }
    ]
  },
  {
    "id": 33,
    "project_id": 5,
    "projectId": 5,
    "column_id": 502,
    "columnId": 502,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "KVAS-504",
    "jiraKey": "KVAS-504",
    "target_version": "אוקטובר",
    "targetVersion": "אוקטובר",
    "title": "בדיקת שרידות קו תקשורת KVAS תחת הפרעות אלקטרומגנטיות",
    "description": "בדיקות סביבה קיצוניות עם רמות רעש RF שונות ומדידת Bit Error Rate.",
    "priority": "CRITICAL",
    "status": "בדיקות קוואס",
    "assignee_id": 6,
    "assigneeId": 6,
    "minion_ids": [
      15
    ],
    "minionIds": [
      15
    ],
    "start_date": "2026-08-08",
    "startDate": "2026-08-08",
    "due_date": "2026-08-25",
    "dueDate": "2026-08-25",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 32,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-08 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 32,
        "task_id": 33,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-09 17:36:46.630830",
        "at": "2026-08-09 17:36:46.630830",
        "updated_at": "2026-08-09 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 33,
        "task_id": 33,
        "user_id": 6,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'בדיקת שרידות קו תקשורת KVAS תחת הפרעות אלקטרומגנטיות' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'בדיקת שרידות קו תקשורת KVAS תחת הפרעות אלקטרומגנטיות' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-08 17:36:46.630830"
      }
    ]
  },
  {
    "id": 34,
    "project_id": 5,
    "projectId": 5,
    "column_id": 501,
    "columnId": 501,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "KVAS-505",
    "jiraKey": "KVAS-505",
    "target_version": "אמצע אוקטובר",
    "targetVersion": "אמצע אוקטובר",
    "title": "הטמעת פרוטוקול KVAS v3.2 עם תמיכה ב-Payloads מוצפנים",
    "description": "שדרוג ספריות הקצה לתמיכה בהצפנת AES-256 על גבי ערוץ KVAS.",
    "priority": "HIGH",
    "status": "לביצוע",
    "assignee_id": 15,
    "assigneeId": 15,
    "minion_ids": [
      16
    ],
    "minionIds": [
      16
    ],
    "start_date": "2026-08-16",
    "startDate": "2026-08-16",
    "due_date": "2026-09-08",
    "dueDate": "2026-09-08",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 33,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-16 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 33,
        "task_id": 34,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-17 17:36:46.630830",
        "at": "2026-08-17 17:36:46.630830",
        "updated_at": "2026-08-17 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 34,
        "task_id": 34,
        "user_id": 15,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הטמעת פרוטוקול KVAS v3.2 עם תמיכה ב-Payloads מוצפנים' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'הטמעת פרוטוקול KVAS v3.2 עם תמיכה ב-Payloads מוצפנים' בסטטוס 'not_started'",
        "created_at": "2026-08-16 17:36:46.630830"
      }
    ]
  },
  {
    "id": 35,
    "project_id": 6,
    "projectId": 6,
    "column_id": 604,
    "columnId": 604,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "E2E-603",
    "jiraKey": "E2E-603",
    "target_version": "נובמבר",
    "targetVersion": "נובמבר",
    "title": "אוטומציה לבדיקת העלאת קבצים מצורפים בגודל עד 25MB",
    "description": "בדיקות תקינות קבצי PDF, PNG, JPG ודחיסת קבצים.",
    "priority": "MEDIUM",
    "status": "הושלם",
    "assignee_id": 15,
    "assigneeId": 15,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-04",
    "startDate": "2026-08-04",
    "due_date": "2026-08-19",
    "dueDate": "2026-08-19",
    "completed_at": "2026-08-17",
    "completedAt": "2026-08-17",
    "created_by": 1,
    "sort_order": 34,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-04 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 34,
        "task_id": 35,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-05 17:36:46.630830",
        "at": "2026-08-05 17:36:46.630830",
        "updated_at": "2026-08-05 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 35,
        "task_id": 35,
        "user_id": 15,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'אוטומציה לבדיקת העלאת קבצים מצורפים בגודל עד 25MB' בסטטוס 'done'",
        "text": "המשימה נוצרה: 'אוטומציה לבדיקת העלאת קבצים מצורפים בגודל עד 25MB' בסטטוס 'done'",
        "created_at": "2026-08-04 17:36:46.630830"
      }
    ]
  },
  {
    "id": 36,
    "project_id": 6,
    "projectId": 6,
    "column_id": 603,
    "columnId": 603,
    "team_id": 3,
    "teamId": 3,
    "jira_key": "E2E-604",
    "jiraKey": "E2E-604",
    "target_version": "סוף נובמבר",
    "targetVersion": "סוף נובמבר",
    "title": "בדיקות רגרסיה אוטומטיות לפני שחרור גרסת Enterprise",
    "description": "הרצת 250 תרחישי בדיקה במקביל ב-GitHub Actions.",
    "priority": "CRITICAL",
    "status": "בדיקות שילובים",
    "assignee_id": 16,
    "assigneeId": 16,
    "minion_ids": [
      6
    ],
    "minionIds": [
      6
    ],
    "start_date": "2026-08-12",
    "startDate": "2026-08-12",
    "due_date": "2026-08-24",
    "dueDate": "2026-08-24",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 35,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-12 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      3
    ],
    "tagIds": [
      3
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 35,
        "task_id": 36,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-13 17:36:46.630830",
        "at": "2026-08-13 17:36:46.630830",
        "updated_at": "2026-08-13 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 36,
        "task_id": 36,
        "user_id": 16,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'בדיקות רגרסיה אוטומטיות לפני שחרור גרסת Enterprise' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'בדיקות רגרסיה אוטומטיות לפני שחרור גרסת Enterprise' בסטטוס 'integration_testing'",
        "created_at": "2026-08-12 17:36:46.630830"
      }
    ]
  },
  {
    "id": 37,
    "project_id": 7,
    "projectId": 7,
    "column_id": 702,
    "columnId": 702,
    "team_id": 4,
    "teamId": 4,
    "jira_key": "SEC-703",
    "jiraKey": "SEC-703",
    "target_version": "דצמבר",
    "targetVersion": "דצמבר",
    "title": "סקר חדירות (Penetration Testing) חיצוני למערכת ה-API",
    "description": "ביצוע מבדק חדירות עצמאי על ידי חברת אבטחה מוסמכת.",
    "priority": "CRITICAL",
    "status": "בדיקות קוואס",
    "assignee_id": 7,
    "assigneeId": 7,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-10",
    "startDate": "2026-08-10",
    "due_date": "2026-08-27",
    "dueDate": "2026-08-27",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 36,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-10 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      5
    ],
    "tagIds": [
      5
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 36,
        "task_id": 37,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-11 17:36:46.630830",
        "at": "2026-08-11 17:36:46.630830",
        "updated_at": "2026-08-11 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 37,
        "task_id": 37,
        "user_id": 7,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'סקר חדירות (Penetration Testing) חיצוני למערכת ה-API' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'סקר חדירות (Penetration Testing) חיצוני למערכת ה-API' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-10 17:36:46.630830"
      }
    ]
  },
  {
    "id": 38,
    "project_id": 7,
    "projectId": 7,
    "column_id": 701,
    "columnId": 701,
    "team_id": 4,
    "teamId": 4,
    "jira_key": "SEC-704",
    "jiraKey": "SEC-704",
    "target_version": "גרסה 2.0",
    "targetVersion": "גרסה 2.0",
    "title": "הגדרת רוטציית מפתחות הצפנה ו-Secrets באמצעות HashiCorp Vault",
    "description": "החלפת סיסמאות ומפתחות אוטומטית כל 30 יום.",
    "priority": "HIGH",
    "status": "לביצוע",
    "assignee_id": 7,
    "assigneeId": 7,
    "minion_ids": [
      12
    ],
    "minionIds": [
      12
    ],
    "start_date": "2026-08-15",
    "startDate": "2026-08-15",
    "due_date": "2026-09-14",
    "dueDate": "2026-09-14",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 37,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-15 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      5
    ],
    "tagIds": [
      5
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 37,
        "task_id": 38,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-16 17:36:46.630830",
        "at": "2026-08-16 17:36:46.630830",
        "updated_at": "2026-08-16 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 38,
        "task_id": 38,
        "user_id": 7,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'הגדרת רוטציית מפתחות הצפנה ו-Secrets באמצעות HashiCorp Vault' בסטטוס 'not_started'",
        "text": "המשימה נוצרה: 'הגדרת רוטציית מפתחות הצפנה ו-Secrets באמצעות HashiCorp Vault' בסטטוס 'not_started'",
        "created_at": "2026-08-15 17:36:46.630830"
      }
    ]
  },
  {
    "id": 39,
    "project_id": 9,
    "projectId": 9,
    "column_id": 902,
    "columnId": 902,
    "team_id": 5,
    "teamId": 5,
    "jira_key": "MOB-903",
    "jiraKey": "MOB-903",
    "target_version": "גרסה 2.1",
    "targetVersion": "גרסה 2.1",
    "title": "התראות Push למכשירים ניידים בעת הקצאת משימה חדשה",
    "description": "חיבור ל-Firebase Cloud Messaging (FCM) ו-Apple APNs.",
    "priority": "HIGH",
    "status": "בדיקות קוואס",
    "assignee_id": 10,
    "assigneeId": 10,
    "minion_ids": [
      8
    ],
    "minionIds": [
      8
    ],
    "start_date": "2026-08-11",
    "startDate": "2026-08-11",
    "due_date": "2026-08-30",
    "dueDate": "2026-08-30",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 38,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-11 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      1
    ],
    "tagIds": [
      1
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 38,
        "task_id": 39,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-12 17:36:46.630830",
        "at": "2026-08-12 17:36:46.630830",
        "updated_at": "2026-08-12 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 39,
        "task_id": 39,
        "user_id": 10,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'התראות Push למכשירים ניידים בעת הקצאת משימה חדשה' בסטטוס 'kvas_testing'",
        "text": "המשימה נוצרה: 'התראות Push למכשירים ניידים בעת הקצאת משימה חדשה' בסטטוס 'kvas_testing'",
        "created_at": "2026-08-11 17:36:46.630830"
      }
    ]
  },
  {
    "id": 40,
    "project_id": 10,
    "projectId": 10,
    "column_id": 1003,
    "columnId": 1003,
    "team_id": 6,
    "teamId": 6,
    "jira_key": "AI-1003",
    "jiraKey": "AI-1003",
    "target_version": "גרסה 3.0",
    "targetVersion": "גרסה 3.0",
    "title": "מנוע המלצות חכם לשיוך משימות לחברי צוות לפי מיומנויות",
    "description": "מודל NLP המנתח את תוכן המשימה ומציע את חבר הצוות המתאים ביותר.",
    "priority": "MEDIUM",
    "status": "בדיקות שילובים",
    "assignee_id": 11,
    "assigneeId": 11,
    "minion_ids": [
      1
    ],
    "minionIds": [
      1
    ],
    "start_date": "2026-08-09",
    "startDate": "2026-08-09",
    "due_date": "2026-09-02",
    "dueDate": "2026-09-02",
    "completed_at": null,
    "completedAt": null,
    "created_by": 1,
    "sort_order": 39,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-09 17:36:46.630830",
    "updated_at": "2026-08-17 18:58:27.451647",
    "tag_ids": [
      2,
      6
    ],
    "tagIds": [
      2,
      6
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [
      {
        "id": 39,
        "task_id": 40,
        "user_id": 1,
        "userId": 1,
        "text": "המשימה מתקדמת בהתאם ללוח הזמנים שנקבע בתרשים הגאנט.",
        "created_at": "2026-08-10 17:36:46.630830",
        "at": "2026-08-10 17:36:46.630830",
        "updated_at": "2026-08-10 17:36:46.630830",
        "is_edited": false,
        "version": 1
      }
    ],
    "history": [
      {
        "id": 40,
        "task_id": 40,
        "user_id": 11,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'מנוע המלצות חכם לשיוך משימות לחברי צוות לפי מיומנויות' בסטטוס 'integration_testing'",
        "text": "המשימה נוצרה: 'מנוע המלצות חכם לשיוך משימות לחברי צוות לפי מיומנויות' בסטטוס 'integration_testing'",
        "created_at": "2026-08-09 17:36:46.630830"
      }
    ]
  },
  {
    "id": 41,
    "project_id": 1,
    "projectId": 1,
    "column_id": 104,
    "columnId": 104,
    "team_id": 1,
    "teamId": 1,
    "jira_key": "TASK-41",
    "jiraKey": "TASK-41",
    "target_version": "אמצע נובמבר",
    "targetVersion": "אמצע נובמבר",
    "title": "משימה א'",
    "description": "",
    "priority": "CRITICAL",
    "status": "הושלם",
    "assignee_id": 1,
    "assigneeId": 1,
    "minion_ids": [],
    "minionIds": [],
    "start_date": "2026-08-17",
    "startDate": "2026-08-17",
    "due_date": "2026-12-31",
    "dueDate": "2026-12-31",
    "completed_at": "2026-08-19",
    "completedAt": "2026-08-19",
    "created_by": 1,
    "sort_order": 35,
    "is_archived": 0,
    "version": 1,
    "created_at": "2026-08-17 19:04:38.507117",
    "updated_at": "2026-08-19 15:45:22.527324",
    "tag_ids": [
      1
    ],
    "tagIds": [
      1
    ],
    "attachments": [],
    "subtasks": [],
    "comments": [],
    "history": [
      {
        "id": 43,
        "task_id": 41,
        "user_id": 1,
        "action": "created",
        "old_value": null,
        "new_value": "המשימה נוצרה: 'משימה א'' בסטטוס 'טרם התחיל'",
        "text": "המשימה נוצרה: 'משימה א'' בסטטוס 'טרם התחיל'",
        "created_at": "2026-08-17 19:04:38.517581"
      },
      {
        "id": 44,
        "task_id": 41,
        "user_id": 1,
        "action": "status_changed",
        "old_value": "טרם התחיל",
        "new_value": "בדיקות קוואס",
        "text": "בדיקות קוואס",
        "created_at": "2026-08-19 15:40:06.602181"
      },
      {
        "id": 45,
        "task_id": 41,
        "user_id": 1,
        "action": "status_changed",
        "old_value": "בדיקות קוואס",
        "new_value": "טרם התחיל",
        "text": "טרם התחיל",
        "created_at": "2026-08-19 15:40:07.423149"
      },
      {
        "id": 46,
        "task_id": 41,
        "user_id": 1,
        "action": "status_changed",
        "old_value": "טרם התחיל",
        "new_value": "הושלם",
        "text": "הושלם",
        "created_at": "2026-08-19 15:45:22.528306"
      }
    ]
  }
];

export const initialVersions: ProjectVersion[] = [
  {
    "id": 1,
    "project_id": null,
    "projectId": null,
    "name": "אוקטובר",
    "release_date": null,
    "releaseDate": null,
    "description": "גרסת שחרור חודש אוקטובר",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 2,
    "project_id": null,
    "projectId": null,
    "name": "אמצע אוקטובר",
    "release_date": null,
    "releaseDate": null,
    "description": "גרסת שחרור אמצע אוקטובר",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 3,
    "project_id": null,
    "projectId": null,
    "name": "נובמבר",
    "release_date": null,
    "releaseDate": null,
    "description": "גרסת שחרור חודש נובמבר",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 4,
    "project_id": null,
    "projectId": null,
    "name": "סוף נובמבר",
    "release_date": null,
    "releaseDate": null,
    "description": "גרסת שחרור סוף נובמבר",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 5,
    "project_id": null,
    "projectId": null,
    "name": "דצמבר",
    "release_date": null,
    "releaseDate": null,
    "description": "גרסת שחרור סוף שנה - דצמבר",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 6,
    "project_id": null,
    "projectId": null,
    "name": "גרסה 2.0",
    "release_date": null,
    "releaseDate": null,
    "description": "שחרור גרסה ראשית 2.0",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 7,
    "project_id": null,
    "projectId": null,
    "name": "גרסה 2.1",
    "release_date": null,
    "releaseDate": null,
    "description": "עדכון תחזוקה וביצועים 2.1",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 8,
    "project_id": null,
    "projectId": null,
    "name": "גרסה 3.0",
    "release_date": null,
    "releaseDate": null,
    "description": "ארכיטקטורה עתידית 3.0",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  },
  {
    "id": 9,
    "project_id": null,
    "projectId": null,
    "name": "אמצע נובמבר",
    "release_date": null,
    "releaseDate": null,
    "description": "",
    "status": "planned",
    "created_at": "2026-08-17 19:07:06.869702"
  }
];
