'use client';

import { useState, useMemo } from 'react';
import { format, parseISO, startOfWeek, endOfWeek, isWithinInterval, subDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Client, WorkItem } from '@/lib/types';

interface WorkItemListProps {
  workItems: WorkItem[];
  clients: Client[];
  onUpdateWorkItem: (id: string, updates: Partial<Omit<WorkItem, 'id' | 'created_at'>>) => void;
  onDeleteWorkItem: (id: string) => void;
}

type DateRange = 'today' | 'week' | 'all';

export function WorkItemList({
  workItems,
  clients,
  onUpdateWorkItem,
  onDeleteWorkItem,
}: WorkItemListProps) {
  const [dateRange, setDateRange] = useState<DateRange>('week');
  const [editingItem, setEditingItem] = useState<WorkItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editDurationHours, setEditDurationHours] = useState('');
  const [editDurationMinutes, setEditDurationMinutes] = useState('');

  const filteredItems = useMemo(() => {
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');

    return workItems
      .filter(item => {
        if (dateRange === 'all') return true;
        if (dateRange === 'today') return item.work_date === todayStr;
        if (dateRange === 'week') {
          const itemDate = parseISO(item.work_date);
          const weekStart = startOfWeek(today, { weekStartsOn: 1 });
          const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
          return isWithinInterval(itemDate, { start: subDays(weekStart, 1), end: weekEnd });
        }
        return true;
      })
      .sort((a, b) => b.work_date.localeCompare(a.work_date));
  }, [workItems, dateRange]);

  const groupedByDate = useMemo(() => {
    const groups: Record<string, WorkItem[]> = {};
    filteredItems.forEach(item => {
      if (!groups[item.work_date]) {
        groups[item.work_date] = [];
      }
      groups[item.work_date].push(item);
    });
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [filteredItems]);

  const getClientName = (clientId: string | null) => {
    if (!clientId) return 'No client';
    return clients.find(c => c.id === clientId)?.name || 'Unknown';
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const startEditing = (item: WorkItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditNote(item.note || '');
    const hours = Math.floor(item.duration_minutes / 60);
    const mins = item.duration_minutes % 60;
    setEditDurationHours(hours.toString());
    setEditDurationMinutes(mins.toString());
  };

  const handleSaveEdit = () => {
    if (!editingItem || !editTitle.trim()) return;

    const hours = parseFloat(editDurationHours) || 0;
    const mins = parseInt(editDurationMinutes) || 0;
    const totalMinutes = Math.round(hours * 60 + mins);

    onUpdateWorkItem(editingItem.id, {
      title: editTitle.trim(),
      note: editNote.trim() || null,
      duration_minutes: totalMinutes > 0 ? totalMinutes : editingItem.duration_minutes,
    });

    setEditingItem(null);
  };

  const totalMinutes = filteredItems.reduce((sum, item) => sum + item.duration_minutes, 0);
  const billableMinutes = filteredItems
    .filter(item => item.billable)
    .reduce((sum, item) => sum + item.duration_minutes, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Work Items</CardTitle>
            <CardDescription>
              Review and confirm your work entries
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant={dateRange === 'today' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDateRange('today')}
            >
              Today
            </Button>
            <Button
              variant={dateRange === 'week' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDateRange('week')}
            >
              This Week
            </Button>
            <Button
              variant={dateRange === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDateRange('all')}
            >
              All
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Summary */}
        <div className="flex gap-4 mb-4 text-sm">
          <div>
            <span className="text-muted-foreground">Total: </span>
            <span className="font-medium">{formatDuration(totalMinutes)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Billable: </span>
            <span className="font-medium">{formatDuration(billableMinutes)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Items: </span>
            <span className="font-medium">{filteredItems.length}</span>
          </div>
        </div>

        <Separator className="mb-4" />

        {groupedByDate.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No work items for this period. Add some work to get started!
          </p>
        ) : (
          <div className="space-y-6">
            {groupedByDate.map(([date, items]) => (
              <div key={date}>
                <h4 className="font-medium text-sm text-muted-foreground mb-2">
                  {format(parseISO(date), 'EEEE, MMM d')}
                </h4>
                <div className="space-y-2">
                  {items.map(item => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg border ${
                        item.confirmed ? 'bg-muted/30' : 'bg-background'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium truncate">{item.title}</span>
                            <Badge variant={item.billable ? 'default' : 'secondary'} className="text-xs">
                              {item.billable ? 'Billable' : 'Non-billable'}
                            </Badge>
                            {item.confirmed && (
                              <Badge variant="outline" className="text-xs">
                                Confirmed
                              </Badge>
                            )}
                          </div>
                          {item.note && (
                            <p className="text-sm text-muted-foreground mt-1 truncate">
                              {item.note}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span>{getClientName(item.client_id)}</span>
                            <span>{formatDuration(item.duration_minutes)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onUpdateWorkItem(item.id, { confirmed: !item.confirmed })}
                          >
                            {item.confirmed ? 'Unconfirm' : 'Confirm'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onUpdateWorkItem(item.id, { billable: !item.billable })}
                          >
                            {item.billable ? 'Unbill' : 'Bill'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEditing(item)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => onDeleteWorkItem(item.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Dialog */}
        <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Work Item</DialogTitle>
              <DialogDescription>
                Update the details of this work item.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-note">Notes</Label>
                <Textarea
                  id="edit-note"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-hours">Hours</Label>
                  <Input
                    id="edit-hours"
                    type="number"
                    min="0"
                    value={editDurationHours}
                    onChange={(e) => setEditDurationHours(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-minutes">Minutes</Label>
                  <Input
                    id="edit-minutes"
                    type="number"
                    min="0"
                    max="59"
                    value={editDurationMinutes}
                    onChange={(e) => setEditDurationMinutes(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingItem(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
