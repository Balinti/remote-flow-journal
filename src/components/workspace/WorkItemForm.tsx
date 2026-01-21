'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Client, WorkItem } from '@/lib/types';

interface WorkItemFormProps {
  clients: Client[];
  onAddWorkItem: (item: Omit<WorkItem, 'id' | 'created_at' | 'updated_at'>) => void;
  onImportSample: () => void;
}

export function WorkItemForm({ clients, onAddWorkItem, onImportSample }: WorkItemFormProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [workDate, setWorkDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [durationHours, setDurationHours] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [billable, setBillable] = useState(true);
  const [clientId, setClientId] = useState<string | null>(clients[0]?.id || null);
  const [calendarText, setCalendarText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const hours = parseFloat(durationHours) || 0;
    const mins = parseInt(durationMinutes) || 0;
    const totalMinutes = Math.round(hours * 60 + mins);

    if (totalMinutes <= 0) return;

    onAddWorkItem({
      client_id: clientId,
      title: title.trim(),
      note: note.trim() || null,
      work_date: workDate,
      duration_minutes: totalMinutes,
      billable,
      confirmed: false,
      source: 'manual',
    });

    // Reset form
    setTitle('');
    setNote('');
    setDurationHours('');
    setDurationMinutes('');
  };

  const parseCalendarEvents = () => {
    if (!calendarText.trim()) return;

    // Simple parser for common calendar formats
    // Expects lines like: "Meeting Title | 1h30m" or "Task Name - 2 hours"
    const lines = calendarText.split('\n').filter(line => line.trim());

    lines.forEach(line => {
      const durationMatch = line.match(/(\d+)\s*h(?:ours?)?(?:\s*(\d+)\s*m(?:in(?:utes?)?)?)?|(\d+)\s*m(?:in(?:utes?)?)?/i);

      let minutes = 60; // Default to 1 hour
      if (durationMatch) {
        if (durationMatch[1]) {
          minutes = parseInt(durationMatch[1]) * 60 + (parseInt(durationMatch[2]) || 0);
        } else if (durationMatch[3]) {
          minutes = parseInt(durationMatch[3]);
        }
      }

      // Extract title (everything before the duration pattern or separator)
      let eventTitle = line
        .replace(/\s*[-|]\s*\d+\s*h(?:ours?)?(?:\s*\d+\s*m(?:in(?:utes?)?)?)?/i, '')
        .replace(/\s*[-|]\s*\d+\s*m(?:in(?:utes?)?)?/i, '')
        .replace(/^\s*[-|]\s*/, '')
        .trim();

      if (!eventTitle) {
        eventTitle = line.split(/[-|]/)[0].trim() || 'Untitled Event';
      }

      if (eventTitle) {
        onAddWorkItem({
          client_id: clientId,
          title: eventTitle,
          note: null,
          work_date: workDate,
          duration_minutes: minutes,
          billable: true,
          confirmed: false,
          source: 'calendar',
        });
      }
    });

    setCalendarText('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Add Work Items</CardTitle>
        <CardDescription>
          Track your work by adding items manually or importing from calendar
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="manual">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="manual">Manual Entry</TabsTrigger>
            <TabsTrigger value="calendar">Paste Events</TabsTrigger>
            <TabsTrigger value="sample">Demo Data</TabsTrigger>
          </TabsList>

          <TabsContent value="manual" className="space-y-4 mt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="work-date">Date</Label>
                  <Input
                    id="work-date"
                    type="date"
                    value={workDate}
                    onChange={(e) => setWorkDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="client-select">Client</Label>
                  <select
                    id="client-select"
                    value={clientId || ''}
                    onChange={(e) => setClientId(e.target.value || null)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">No client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">Task Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., API development"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="note">Notes (optional)</Label>
                <Textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Implemented user authentication endpoints"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration-hours">Hours</Label>
                  <Input
                    id="duration-hours"
                    type="number"
                    min="0"
                    step="0.5"
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration-minutes">Minutes</Label>
                  <Input
                    id="duration-minutes"
                    type="number"
                    min="0"
                    max="59"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="billable"
                  checked={billable}
                  onChange={(e) => setBillable(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="billable" className="text-sm font-normal">
                  Billable
                </Label>
              </div>

              <Button type="submit" className="w-full" disabled={!title.trim()}>
                Add Work Item
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="calendar" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="calendar-paste">Paste Calendar Events</Label>
              <Textarea
                id="calendar-paste"
                value={calendarText}
                onChange={(e) => setCalendarText(e.target.value)}
                placeholder="Paste events here, one per line&#10;e.g., Team meeting | 1h&#10;Code review - 30min&#10;Development work 2h30m"
                rows={6}
              />
              <p className="text-xs text-muted-foreground">
                Supports formats like: &quot;Task | 1h30m&quot;, &quot;Task - 2 hours&quot;, &quot;Task 45min&quot;
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="paste-date">Date for all events</Label>
                <Input
                  id="paste-date"
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paste-client">Client</Label>
                <select
                  id="paste-client"
                  value={clientId || ''}
                  onChange={(e) => setClientId(e.target.value || null)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">No client</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              onClick={parseCalendarEvents}
              className="w-full"
              disabled={!calendarText.trim()}
            >
              Import Events
            </Button>
          </TabsContent>

          <TabsContent value="sample" className="mt-4">
            <div className="text-center space-y-4 py-4">
              <div className="space-y-2">
                <p className="text-muted-foreground">
                  Get started quickly with a sample week of work items.
                </p>
                <p className="text-sm text-muted-foreground">
                  This will create a demo client and populate realistic work entries
                  from the past week.
                </p>
              </div>
              <Button onClick={onImportSample} variant="secondary" size="lg">
                Import Sample Week
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
