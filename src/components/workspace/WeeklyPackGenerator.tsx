'use client';

import { useState, useMemo } from 'react';
import { format, parseISO, startOfWeek, endOfWeek, subWeeks } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Client, WorkItem, WeeklyPackContent, TimesheetLine, GeneratedArtifact } from '@/lib/types';

interface WeeklyPackGeneratorProps {
  clients: Client[];
  workItems: WorkItem[];
  selectedClientId: string | null;
  onGeneratePack: (clientId: string, periodStart: string, periodEnd: string) => Promise<WeeklyPackContent | null>;
  onSaveArtifact: (artifact: Omit<GeneratedArtifact, 'id' | 'created_at'>) => void;
  onExportCSV: (lines: TimesheetLine[], clientName: string) => void;
  onCopyToClipboard: (text: string) => void;
  canExport: boolean;
  isGoldenExport: boolean;
  isGenerating: boolean;
}

type WeekOption = 'this' | 'last';

export function WeeklyPackGenerator({
  clients,
  workItems,
  selectedClientId,
  onGeneratePack,
  onSaveArtifact,
  onExportCSV,
  onCopyToClipboard,
  canExport,
  isGoldenExport,
  isGenerating,
}: WeeklyPackGeneratorProps) {
  const [weekOption, setWeekOption] = useState<WeekOption>('this');
  const [generatedPack, setGeneratedPack] = useState<WeeklyPackContent | null>(null);
  

  const selectedClient = clients.find(c => c.id === selectedClientId);

  const { periodStart, periodEnd } = useMemo(() => {
    const today = new Date();
    const baseDate = weekOption === 'last' ? subWeeks(today, 1) : today;
    const start = startOfWeek(baseDate, { weekStartsOn: 1 });
    const end = endOfWeek(baseDate, { weekStartsOn: 1 });
    return {
      periodStart: format(start, 'yyyy-MM-dd'),
      periodEnd: format(end, 'yyyy-MM-dd'),
    };
  }, [weekOption]);

  const relevantItems = useMemo(() => {
    return workItems.filter(item => {
      if (selectedClientId && item.client_id !== selectedClientId) return false;
      if (!item.confirmed) return false;
      return item.work_date >= periodStart && item.work_date <= periodEnd;
    });
  }, [workItems, selectedClientId, periodStart, periodEnd]);

  const totalMinutes = relevantItems.reduce((sum, item) => sum + item.duration_minutes, 0);
  const billableMinutes = relevantItems
    .filter(item => item.billable)
    .reduce((sum, item) => sum + item.duration_minutes, 0);

  const handleGenerate = async () => {
    if (!selectedClientId) return;

    const pack = await onGeneratePack(selectedClientId, periodStart, periodEnd);
    if (pack) {
      setGeneratedPack(pack);

      // Save artifact
      onSaveArtifact({
        client_id: selectedClientId,
        period_start: periodStart,
        period_end: periodEnd,
        type: 'weekly_pack',
        content: pack,
      });
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const formatStatusEmail = () => {
    if (!generatedPack) return '';

    const { status_update } = generatedPack;
    let email = `Hi,\n\nHere's my weekly status update for ${format(parseISO(periodStart), 'MMM d')} - ${format(parseISO(periodEnd), 'MMM d')}:\n\n`;

    if (status_update.highlights.length > 0) {
      email += `**Highlights:**\n${status_update.highlights.map(h => `- ${h}`).join('\n')}\n\n`;
    }

    if (status_update.blockers.length > 0) {
      email += `**Blockers:**\n${status_update.blockers.map(b => `- ${b}`).join('\n')}\n\n`;
    }

    if (status_update.next_steps.length > 0) {
      email += `**Next Steps:**\n${status_update.next_steps.map(n => `- ${n}`).join('\n')}\n\n`;
    }

    email += `Best regards`;
    return email;
  };

  const formatInvoiceEmail = () => {
    if (!generatedPack) return '';

    const { invoice } = generatedPack;
    let email = `Hi,\n\nPlease find below the invoice details for ${format(parseISO(periodStart), 'MMM d')} - ${format(parseISO(periodEnd), 'MMM d')}:\n\n`;

    email += `${invoice.narrative}\n\n`;
    email += `**Summary:**\n`;
    email += `- Total Hours: ${invoice.total_hours.toFixed(1)}\n`;

    if (invoice.total_amount !== null) {
      email += `- Total Amount: $${invoice.total_amount.toFixed(2)}\n`;
    }

    email += `\n**Line Items:**\n`;
    invoice.line_items.forEach(item => {
      email += `- ${item.description}: ${item.hours.toFixed(1)}h`;
      if (item.amount !== null) {
        email += ` ($${item.amount.toFixed(2)})`;
      }
      email += '\n';
    });

    email += `\nBest regards`;
    return email;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Generate Weekly Pack</CardTitle>
        <CardDescription>
          Create timesheets, status updates, and invoice narratives from confirmed work items
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Period Selection */}
        <div className="flex gap-2">
          <Button
            variant={weekOption === 'this' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setWeekOption('this');
              setGeneratedPack(null);
              
            }}
          >
            This Week
          </Button>
          <Button
            variant={weekOption === 'last' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setWeekOption('last');
              setGeneratedPack(null);
              
            }}
          >
            Last Week
          </Button>
        </div>

        <div className="text-sm text-muted-foreground">
          Period: {format(parseISO(periodStart), 'MMM d')} - {format(parseISO(periodEnd), 'MMM d, yyyy')}
        </div>

        {/* Client Selection Reminder */}
        {!selectedClient ? (
          <div className="p-4 bg-muted rounded-lg text-center">
            <p className="text-sm text-muted-foreground">
              Select a client from the Clients panel to generate a weekly pack.
            </p>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="p-4 bg-muted/50 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Client:</span>
                <span className="text-sm font-medium">{selectedClient.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Confirmed Items:</span>
                <span className="text-sm font-medium">{relevantItems.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Total Time:</span>
                <span className="text-sm font-medium">{formatDuration(totalMinutes)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Billable Time:</span>
                <span className="text-sm font-medium">{formatDuration(billableMinutes)}</span>
              </div>
              {selectedClient.hourly_rate && (
                <div className="flex justify-between">
                  <span className="text-sm">Estimated Amount:</span>
                  <span className="text-sm font-medium">
                    ${((billableMinutes / 60) * selectedClient.hourly_rate).toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {relevantItems.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No confirmed work items for this client in the selected period.
                Confirm some items first!
              </p>
            ) : (
              <Button
                onClick={handleGenerate}
                className="w-full"
                disabled={isGenerating}
              >
                {isGenerating ? 'Generating...' : 'Generate Weekly Pack'}
              </Button>
            )}
          </>
        )}

        {/* Generated Pack Display */}
        {generatedPack && (
          <>
            <Separator />

            <Tabs defaultValue="timesheet">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="timesheet">Timesheet</TabsTrigger>
                <TabsTrigger value="status">Status Update</TabsTrigger>
                <TabsTrigger value="invoice">Invoice</TabsTrigger>
              </TabsList>

              <TabsContent value="timesheet" className="space-y-4 mt-4">
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-4 py-2 text-left">Date</th>
                        <th className="px-4 py-2 text-left">Hours</th>
                        <th className="px-4 py-2 text-left">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {generatedPack.timesheet_lines.map((line, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-4 py-2">{format(parseISO(line.date), 'MMM d')}</td>
                          <td className="px-4 py-2">{line.duration_hours.toFixed(1)}</td>
                          <td className="px-4 py-2">{line.description}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-muted">
                      <tr className="border-t font-medium">
                        <td className="px-4 py-2">Total</td>
                        <td className="px-4 py-2">
                          {generatedPack.timesheet_lines
                            .reduce((sum, l) => sum + l.duration_hours, 0)
                            .toFixed(1)}
                        </td>
                        <td className="px-4 py-2"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <Button
                  variant="outline"
                  onClick={() => onExportCSV(generatedPack.timesheet_lines, selectedClient?.name || 'Client')}
                  disabled={!canExport && !isGoldenExport}
                  className="w-full"
                >
                  {canExport || isGoldenExport
                    ? `Export CSV${isGoldenExport ? ' (Free)' : ''}`
                    : 'Upgrade to export more'}
                </Button>
              </TabsContent>

              <TabsContent value="status" className="space-y-4 mt-4">
                <div className="space-y-4">
                  {generatedPack.status_update.highlights.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Highlights</h4>
                      <ul className="space-y-1">
                        {generatedPack.status_update.highlights.map((h, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <Badge variant="default" className="mt-0.5 h-2 w-2 p-0 rounded-full" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedPack.status_update.blockers.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Blockers</h4>
                      <ul className="space-y-1">
                        {generatedPack.status_update.blockers.map((b, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <Badge variant="destructive" className="mt-0.5 h-2 w-2 p-0 rounded-full" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedPack.status_update.next_steps.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Next Steps</h4>
                      <ul className="space-y-1">
                        {generatedPack.status_update.next_steps.map((n, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <Badge variant="secondary" className="mt-0.5 h-2 w-2 p-0 rounded-full" />
                            {n}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <Button
                  variant="outline"
                  onClick={() => {
                    onCopyToClipboard(formatStatusEmail());
                  }}
                  className="w-full"
                >
                  Copy Status Email
                </Button>
              </TabsContent>

              <TabsContent value="invoice" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Summary</h4>
                    <p className="text-sm text-muted-foreground">
                      {generatedPack.invoice.narrative}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Line Items</h4>
                    <div className="rounded-lg border overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-muted">
                          <tr>
                            <th className="px-4 py-2 text-left">Description</th>
                            <th className="px-4 py-2 text-right">Hours</th>
                            {generatedPack.invoice.line_items[0]?.amount !== null && (
                              <th className="px-4 py-2 text-right">Amount</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {generatedPack.invoice.line_items.map((item, i) => (
                            <tr key={i} className="border-t">
                              <td className="px-4 py-2">{item.description}</td>
                              <td className="px-4 py-2 text-right">{item.hours.toFixed(1)}</td>
                              {item.amount !== null && (
                                <td className="px-4 py-2 text-right">${item.amount.toFixed(2)}</td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-muted font-medium">
                          <tr className="border-t">
                            <td className="px-4 py-2">Total</td>
                            <td className="px-4 py-2 text-right">
                              {generatedPack.invoice.total_hours.toFixed(1)}
                            </td>
                            {generatedPack.invoice.total_amount !== null && (
                              <td className="px-4 py-2 text-right">
                                ${generatedPack.invoice.total_amount.toFixed(2)}
                              </td>
                            )}
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  onClick={() => {
                    onCopyToClipboard(formatInvoiceEmail());
                  }}
                  className="w-full"
                >
                  Copy Invoice Email
                </Button>
              </TabsContent>
            </Tabs>
          </>
        )}
      </CardContent>
    </Card>
  );
}
