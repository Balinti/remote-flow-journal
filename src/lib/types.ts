// Shared types for the application

export interface Client {
  id: string;
  name: string;
  hourly_rate: number | null;
  created_at: string;
}

export interface WorkItem {
  id: string;
  client_id: string | null;
  title: string;
  note: string | null;
  work_date: string; // YYYY-MM-DD format
  duration_minutes: number;
  billable: boolean;
  confirmed: boolean;
  source: 'manual' | 'calendar' | 'sample';
  created_at: string;
  updated_at: string;
}

export interface GeneratedArtifact {
  id: string;
  client_id: string;
  period_start: string;
  period_end: string;
  type: 'weekly_pack';
  content: WeeklyPackContent;
  created_at: string;
}

export interface WeeklyPackContent {
  timesheet_lines: TimesheetLine[];
  status_update: StatusUpdate;
  invoice: InvoiceContent;
}

export interface TimesheetLine {
  date: string;
  duration_hours: number;
  description: string;
}

export interface StatusUpdate {
  highlights: string[];
  blockers: string[];
  next_steps: string[];
}

export interface InvoiceContent {
  narrative: string;
  line_items: InvoiceLineItem[];
  total_hours: number;
  total_amount: number | null;
}

export interface InvoiceLineItem {
  description: string;
  hours: number;
  rate: number | null;
  amount: number | null;
}

export interface LocalUsage {
  month: string; // YYYY-MM format
  exports_count: number;
}

export interface LocalStorageData {
  clients: Client[];
  workItems: WorkItem[];
  artifacts: GeneratedArtifact[];
  usage: LocalUsage;
  goldenExportUsed: boolean;
  lastEngagementTs: string | null;
  migratedUserId: string | null;
}

export interface UserPlan {
  plan: 'free' | 'pro';
  limits: {
    maxClients: number;
    historyDays: number;
    exportsPerMonth: number;
  };
  usage: {
    clientsCount: number;
    exportsThisMonth: number;
  };
  canExport: boolean;
  canAddClient: boolean;
}

export const FREE_LIMITS = {
  maxClients: 1,
  historyDays: 7,
  exportsPerMonth: 3,
};

export const PRO_LIMITS = {
  maxClients: Infinity,
  historyDays: 90,
  exportsPerMonth: Infinity,
};
