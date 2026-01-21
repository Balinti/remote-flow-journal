'use client';

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/components/GoogleAuth';
import { ClientManager } from '@/components/workspace/ClientManager';
import { WorkItemForm } from '@/components/workspace/WorkItemForm';
import { WorkItemList } from '@/components/workspace/WorkItemList';
import { WeeklyPackGenerator } from '@/components/workspace/WeeklyPackGenerator';
import { SavePrompt } from '@/components/workspace/SavePrompt';
import {
  Client,
  WorkItem,
  GeneratedArtifact,
  WeeklyPackContent,
  FREE_LIMITS,
} from '@/lib/types';
import {
  getLocalData,
  saveLocalData,
  importSampleWeek,
  shouldShowMigrationPrompt,
  markAsMigrated,
  getDataForMigration,
} from '@/lib/local-storage';
import { v4 as uuidv4 } from 'uuid';

export default function AppPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [clients, setClients] = useState<Client[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [artifacts, setArtifacts] = useState<GeneratedArtifact[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [goldenExportUsed, setGoldenExportUsed] = useState(false);
  const [exportsThisMonth, setExportsThisMonth] = useState(0);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasMigrated, setHasMigrated] = useState(false);

  // Load data from localStorage on mount
  useEffect(() => {
    const data = getLocalData();
    setClients(data.clients);
    setWorkItems(data.workItems);
    setArtifacts(data.artifacts);
    setGoldenExportUsed(data.goldenExportUsed);
    setExportsThisMonth(data.usage.exports_count);
    setHasMigrated(!!data.migratedUserId);

    // Select first client if available
    if (data.clients.length > 0) {
      setSelectedClientId(data.clients[0].id);
    }
  }, []);

  // Handle user sign in - migrate data
  useEffect(() => {
    if (user && !hasMigrated) {
      migrateDataToCloud();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, hasMigrated]);

  // Show save prompt after meaningful engagement
  useEffect(() => {
    if (!user && shouldShowMigrationPrompt() && !showSavePrompt) {
      // Delay showing prompt a bit
      const timer = setTimeout(() => {
        setShowSavePrompt(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [user, workItems, artifacts, showSavePrompt]);

  const migrateDataToCloud = async () => {
    if (!user) return;

    const data = getDataForMigration();
    if (data.clients.length === 0 && data.workItems.length === 0) {
      markAsMigrated(user.id);
      setHasMigrated(true);
      return;
    }

    try {
      // For now, just mark as migrated since app-data Supabase may not be configured
      // In production, this would sync to the cloud
      markAsMigrated(user.id);
      setHasMigrated(true);

      toast({
        title: 'Data saved',
        description: 'Your local data has been preserved. Cloud sync coming soon!',
      });
    } catch (error) {
      console.error('Migration error:', error);
      toast({
        title: 'Migration note',
        description: 'Working in local mode. Your data is saved locally.',
        variant: 'default',
      });
    }
  };

  // Persist to localStorage whenever state changes
  const persistData = useCallback(() => {
    const data = getLocalData();
    data.clients = clients;
    data.workItems = workItems;
    data.artifacts = artifacts;
    data.goldenExportUsed = goldenExportUsed;
    data.usage.exports_count = exportsThisMonth;
    saveLocalData(data);
  }, [clients, workItems, artifacts, goldenExportUsed, exportsThisMonth]);

  useEffect(() => {
    if (clients.length > 0 || workItems.length > 0) {
      persistData();
    }
  }, [clients, workItems, artifacts, goldenExportUsed, exportsThisMonth, persistData]);

  // Client operations
  const handleAddClient = (name: string, hourlyRate: number | null) => {
    const newClient: Client = {
      id: uuidv4(),
      name,
      hourly_rate: hourlyRate,
      created_at: new Date().toISOString(),
    };
    setClients(prev => [...prev, newClient]);
    setSelectedClientId(newClient.id);
    toast({ title: 'Client added', description: `Added ${name}` });
  };

  const handleUpdateClient = (id: string, updates: Partial<Pick<Client, 'name' | 'hourly_rate'>>) => {
    setClients(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updates } : c))
    );
    toast({ title: 'Client updated' });
  };

  const handleDeleteClient = (id: string) => {
    setClients(prev => prev.filter(c => c.id !== id));
    setWorkItems(prev => prev.filter(w => w.client_id !== id));
    if (selectedClientId === id) {
      setSelectedClientId(clients.find(c => c.id !== id)?.id || null);
    }
    toast({ title: 'Client deleted' });
  };

  // Work item operations
  const handleAddWorkItem = (item: Omit<WorkItem, 'id' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const newItem: WorkItem = {
      ...item,
      id: uuidv4(),
      created_at: now,
      updated_at: now,
    };
    setWorkItems(prev => [...prev, newItem]);
    toast({ title: 'Work item added' });
  };

  const handleUpdateWorkItem = (id: string, updates: Partial<Omit<WorkItem, 'id' | 'created_at'>>) => {
    setWorkItems(prev =>
      prev.map(w =>
        w.id === id
          ? { ...w, ...updates, updated_at: new Date().toISOString() }
          : w
      )
    );
  };

  const handleDeleteWorkItem = (id: string) => {
    setWorkItems(prev => prev.filter(w => w.id !== id));
    toast({ title: 'Work item deleted' });
  };

  const handleImportSample = () => {
    importSampleWeek();
    const data = getLocalData();
    setClients(data.clients);
    setWorkItems(data.workItems);
    if (data.clients.length > 0 && !selectedClientId) {
      setSelectedClientId(data.clients[0].id);
    }
    toast({
      title: 'Sample data imported',
      description: 'A demo client and work items have been added.',
    });
  };

  // Generate weekly pack
  const handleGeneratePack = async (
    clientId: string,
    periodStart: string,
    periodEnd: string
  ): Promise<WeeklyPackContent | null> => {
    setIsGenerating(true);

    const client = clients.find(c => c.id === clientId);
    const relevantItems = workItems.filter(
      w => w.client_id === clientId && w.confirmed && w.work_date >= periodStart && w.work_date <= periodEnd
    );

    try {
      // Try API first
      const response = await fetch('/api/generate/weekly-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client,
          workItems: relevantItems,
          periodStart,
          periodEnd,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setIsGenerating(false);
        return data;
      }
    } catch (error) {
      console.error('API error, using fallback:', error);
    }

    // Fallback to deterministic generation
    const pack = generateFallbackPack(client!, relevantItems, periodStart, periodEnd);
    setIsGenerating(false);
    return pack;
  };

  const generateFallbackPack = (
    client: Client,
    items: WorkItem[],
    periodStart: string,
    periodEnd: string
  ): WeeklyPackContent => {
    // Group items by date for timesheet
    const byDate: Record<string, WorkItem[]> = {};
    items.forEach(item => {
      if (!byDate[item.work_date]) {
        byDate[item.work_date] = [];
      }
      byDate[item.work_date].push(item);
    });

    const timesheet_lines = Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, dayItems]) => ({
        date,
        duration_hours: dayItems.reduce((sum, i) => sum + i.duration_minutes, 0) / 60,
        description: dayItems.map(i => i.title).join('; '),
      }));

    const totalHours = items.reduce((sum, i) => sum + i.duration_minutes, 0) / 60;
    const billableHours = items
      .filter(i => i.billable)
      .reduce((sum, i) => sum + i.duration_minutes, 0) / 60;

    // Generate highlights from work items
    const highlights = items.slice(0, 3).map(i => i.title);
    const blockers: string[] = [];
    const next_steps = ['Continue ongoing development work', 'Review and refine deliverables'];

    // Generate invoice
    const lineItems = Object.entries(byDate).map(([, dayItems]) => {
      const hours = dayItems.reduce((sum, i) => sum + i.duration_minutes, 0) / 60;
      return {
        description: dayItems.map(i => i.title).join(', '),
        hours,
        rate: client.hourly_rate,
        amount: client.hourly_rate ? hours * client.hourly_rate : null,
      };
    });

    const totalAmount = client.hourly_rate ? billableHours * client.hourly_rate : null;

    const narrative = `During the period ${periodStart} to ${periodEnd}, work focused on ${highlights.join(', ')}. A total of ${totalHours.toFixed(1)} hours were logged, with ${billableHours.toFixed(1)} hours billable.`;

    return {
      timesheet_lines,
      status_update: {
        highlights,
        blockers,
        next_steps,
      },
      invoice: {
        narrative,
        line_items: lineItems,
        total_hours: totalHours,
        total_amount: totalAmount,
      },
    };
  };

  const handleSaveArtifact = (artifact: Omit<GeneratedArtifact, 'id' | 'created_at'>) => {
    const newArtifact: GeneratedArtifact = {
      ...artifact,
      id: uuidv4(),
      created_at: new Date().toISOString(),
    };
    setArtifacts(prev => [...prev, newArtifact]);
  };

  const handleExportCSV = (
    lines: { date: string; duration_hours: number; description: string }[],
    clientName: string
  ) => {
    // Check if can export
    if (!canExport && goldenExportUsed) {
      toast({
        title: 'Export limit reached',
        description: 'Upgrade to Pro for unlimited exports.',
        variant: 'destructive',
      });
      return;
    }

    // Use golden export if available
    if (!goldenExportUsed) {
      setGoldenExportUsed(true);
    } else {
      setExportsThisMonth(prev => prev + 1);
    }

    // Generate CSV
    const headers = ['Date', 'Hours', 'Description'];
    const rows = lines.map(l => [l.date, l.duration_hours.toFixed(2), `"${l.description}"`]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    // Download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet-${clientName.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'CSV exported',
      description: goldenExportUsed ? undefined : 'You used your free export!',
    });

    // Show save prompt after export
    if (!user) {
      setShowSavePrompt(true);
    }
  };

  const handleCopyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Copied to clipboard' });
    } catch {
      toast({
        title: 'Copy failed',
        description: 'Please select and copy manually.',
        variant: 'destructive',
      });
    }
  };

  const canAddMoreClients = clients.length < FREE_LIMITS.maxClients || !!user;
  const canExport = !goldenExportUsed || exportsThisMonth < FREE_LIMITS.exportsPerMonth || !!user;
  const isGoldenExport = !goldenExportUsed;

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Workspace</h1>
          <p className="text-muted-foreground">
            Track your work and generate client-ready reports
          </p>
        </div>
        {user && (
          <div className="text-sm text-muted-foreground">
            Signed in as {user.email}
          </div>
        )}
      </div>

      {/* Save Prompt */}
      {showSavePrompt && !user && (
        <SavePrompt onDismiss={() => setShowSavePrompt(false)} />
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Clients & Add Items */}
        <div className="space-y-6">
          <ClientManager
            clients={clients}
            selectedClientId={selectedClientId}
            onSelectClient={setSelectedClientId}
            onAddClient={handleAddClient}
            onUpdateClient={handleUpdateClient}
            onDeleteClient={handleDeleteClient}
            canAddMore={canAddMoreClients}
          />

          <WorkItemForm
            clients={clients}
            onAddWorkItem={handleAddWorkItem}
            onImportSample={handleImportSample}
          />
        </div>

        {/* Middle Column - Work Items List */}
        <div>
          <WorkItemList
            workItems={workItems}
            clients={clients}
            onUpdateWorkItem={handleUpdateWorkItem}
            onDeleteWorkItem={handleDeleteWorkItem}
          />
        </div>

        {/* Right Column - Generate & Export */}
        <div>
          <WeeklyPackGenerator
            clients={clients}
            workItems={workItems}
            selectedClientId={selectedClientId}
            onGeneratePack={handleGeneratePack}
            onSaveArtifact={handleSaveArtifact}
            onExportCSV={handleExportCSV}
            onCopyToClipboard={handleCopyToClipboard}
            canExport={canExport}
            isGoldenExport={isGoldenExport}
            isGenerating={isGenerating}
          />
        </div>
      </div>
    </div>
  );
}
