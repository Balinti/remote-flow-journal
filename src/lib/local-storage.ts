'use client';

import { v4 as uuidv4 } from 'uuid';
import { format, startOfMonth, subDays } from 'date-fns';
import {
  Client,
  WorkItem,
  GeneratedArtifact,
  LocalStorageData,
  LocalUsage,
  FREE_LIMITS,
} from './types';

const STORAGE_KEY = 'flow-journal-data';

function getDefaultData(): LocalStorageData {
  const now = new Date();
  return {
    clients: [],
    workItems: [],
    artifacts: [],
    usage: {
      month: format(startOfMonth(now), 'yyyy-MM'),
      exports_count: 0,
    },
    goldenExportUsed: false,
    lastEngagementTs: null,
    migratedUserId: null,
  };
}

export function getLocalData(): LocalStorageData {
  if (typeof window === 'undefined') {
    return getDefaultData();
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return getDefaultData();
    }
    const data = JSON.parse(stored) as LocalStorageData;

    // Reset usage if month changed
    const currentMonth = format(startOfMonth(new Date()), 'yyyy-MM');
    if (data.usage.month !== currentMonth) {
      data.usage = { month: currentMonth, exports_count: 0 };
      saveLocalData(data);
    }

    return data;
  } catch {
    return getDefaultData();
  }
}

export function saveLocalData(data: LocalStorageData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function updateEngagement(): void {
  const data = getLocalData();
  data.lastEngagementTs = new Date().toISOString();
  saveLocalData(data);
}

// Client operations
export function getClients(): Client[] {
  return getLocalData().clients;
}

export function addClient(name: string, hourlyRate: number | null): Client | null {
  const data = getLocalData();

  // Check free limit
  if (data.clients.length >= FREE_LIMITS.maxClients && !data.migratedUserId) {
    // Allow if they haven't hit the limit yet in anonymous mode
    // Pro users will be handled server-side
  }

  const client: Client = {
    id: uuidv4(),
    name,
    hourly_rate: hourlyRate,
    created_at: new Date().toISOString(),
  };

  data.clients.push(client);
  saveLocalData(data);
  updateEngagement();
  return client;
}

export function updateClient(id: string, updates: Partial<Pick<Client, 'name' | 'hourly_rate'>>): Client | null {
  const data = getLocalData();
  const index = data.clients.findIndex(c => c.id === id);
  if (index === -1) return null;

  data.clients[index] = { ...data.clients[index], ...updates };
  saveLocalData(data);
  return data.clients[index];
}

export function deleteClient(id: string): boolean {
  const data = getLocalData();
  const index = data.clients.findIndex(c => c.id === id);
  if (index === -1) return false;

  data.clients.splice(index, 1);
  // Also remove associated work items
  data.workItems = data.workItems.filter(w => w.client_id !== id);
  saveLocalData(data);
  return true;
}

// Work item operations
export function getWorkItems(): WorkItem[] {
  return getLocalData().workItems;
}

export function addWorkItem(item: Omit<WorkItem, 'id' | 'created_at' | 'updated_at'>): WorkItem {
  const data = getLocalData();
  const now = new Date().toISOString();

  const workItem: WorkItem = {
    ...item,
    id: uuidv4(),
    created_at: now,
    updated_at: now,
  };

  data.workItems.push(workItem);
  saveLocalData(data);
  updateEngagement();
  return workItem;
}

export function updateWorkItem(id: string, updates: Partial<Omit<WorkItem, 'id' | 'created_at'>>): WorkItem | null {
  const data = getLocalData();
  const index = data.workItems.findIndex(w => w.id === id);
  if (index === -1) return null;

  data.workItems[index] = {
    ...data.workItems[index],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  saveLocalData(data);
  return data.workItems[index];
}

export function deleteWorkItem(id: string): boolean {
  const data = getLocalData();
  const index = data.workItems.findIndex(w => w.id === id);
  if (index === -1) return false;

  data.workItems.splice(index, 1);
  saveLocalData(data);
  return true;
}

// Artifact operations
export function getArtifacts(): GeneratedArtifact[] {
  return getLocalData().artifacts;
}

export function addArtifact(artifact: Omit<GeneratedArtifact, 'id' | 'created_at'>): GeneratedArtifact {
  const data = getLocalData();

  const newArtifact: GeneratedArtifact = {
    ...artifact,
    id: uuidv4(),
    created_at: new Date().toISOString(),
  };

  data.artifacts.push(newArtifact);
  saveLocalData(data);
  return newArtifact;
}

// Usage tracking
export function getUsage(): LocalUsage {
  return getLocalData().usage;
}

export function incrementExportCount(): LocalUsage {
  const data = getLocalData();
  data.usage.exports_count += 1;
  saveLocalData(data);
  return data.usage;
}

export function canExport(): boolean {
  const data = getLocalData();

  // Golden export: first export is always free
  if (!data.goldenExportUsed) {
    return true;
  }

  // Check monthly limit for anonymous users
  return data.usage.exports_count < FREE_LIMITS.exportsPerMonth;
}

export function useGoldenExport(): void {
  const data = getLocalData();
  data.goldenExportUsed = true;
  saveLocalData(data);
}

export function isGoldenExportUsed(): boolean {
  return getLocalData().goldenExportUsed;
}

// Sample data generation
export function importSampleWeek(): void {
  const data = getLocalData();

  // Create a sample client if none exists
  let client = data.clients[0];
  if (!client) {
    client = {
      id: uuidv4(),
      name: 'Acme Corp',
      hourly_rate: 75,
      created_at: new Date().toISOString(),
    };
    data.clients.push(client);
  }

  const today = new Date();
  const sampleItems: Omit<WorkItem, 'id' | 'created_at' | 'updated_at'>[] = [
    {
      client_id: client.id,
      title: 'Sprint planning meeting',
      note: 'Discussed Q1 roadmap priorities and assigned tasks',
      work_date: format(subDays(today, 4), 'yyyy-MM-dd'),
      duration_minutes: 60,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'API integration development',
      note: 'Built REST endpoints for user authentication',
      work_date: format(subDays(today, 4), 'yyyy-MM-dd'),
      duration_minutes: 180,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Code review and feedback',
      note: 'Reviewed PR #234 for payment module',
      work_date: format(subDays(today, 3), 'yyyy-MM-dd'),
      duration_minutes: 45,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Database optimization',
      note: 'Indexed slow queries, improved dashboard load time by 40%',
      work_date: format(subDays(today, 3), 'yyyy-MM-dd'),
      duration_minutes: 120,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Client sync call',
      note: 'Weekly status update with stakeholders',
      work_date: format(subDays(today, 2), 'yyyy-MM-dd'),
      duration_minutes: 30,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Frontend feature implementation',
      note: 'Built dashboard analytics charts',
      work_date: format(subDays(today, 2), 'yyyy-MM-dd'),
      duration_minutes: 240,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Bug fixes',
      note: 'Fixed login session timeout issue',
      work_date: format(subDays(today, 1), 'yyyy-MM-dd'),
      duration_minutes: 90,
      billable: true,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Documentation update',
      note: 'Updated API docs with new endpoints',
      work_date: format(subDays(today, 1), 'yyyy-MM-dd'),
      duration_minutes: 60,
      billable: false,
      confirmed: true,
      source: 'sample',
    },
    {
      client_id: client.id,
      title: 'Testing and QA',
      note: 'Wrote unit tests for payment module',
      work_date: format(today, 'yyyy-MM-dd'),
      duration_minutes: 120,
      billable: true,
      confirmed: false,
      source: 'sample',
    },
  ];

  const now = new Date().toISOString();
  sampleItems.forEach(item => {
    data.workItems.push({
      ...item,
      id: uuidv4(),
      created_at: now,
      updated_at: now,
    });
  });

  saveLocalData(data);
  updateEngagement();
}

// Check if data needs migration prompt
export function shouldShowMigrationPrompt(): boolean {
  const data = getLocalData();

  // Don't show if already migrated
  if (data.migratedUserId) return false;

  // Show after meaningful engagement (has work items or has exported)
  const hasWorkItems = data.workItems.length > 0;
  const hasExported = data.goldenExportUsed || data.usage.exports_count > 0;
  const hasArtifacts = data.artifacts.length > 0;

  return hasWorkItems && (hasExported || hasArtifacts);
}

// Mark as migrated
export function markAsMigrated(userId: string): void {
  const data = getLocalData();
  data.migratedUserId = userId;
  saveLocalData(data);
}

// Get all data for migration
export function getDataForMigration(): LocalStorageData {
  return getLocalData();
}

// Clear local data after migration (optional - keep as cache)
export function clearLocalData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}
