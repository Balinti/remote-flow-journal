'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Client } from '@/lib/types';

interface ClientManagerProps {
  clients: Client[];
  selectedClientId: string | null;
  onSelectClient: (id: string | null) => void;
  onAddClient: (name: string, hourlyRate: number | null) => void;
  onUpdateClient: (id: string, updates: Partial<Pick<Client, 'name' | 'hourly_rate'>>) => void;
  onDeleteClient: (id: string) => void;
  canAddMore: boolean;
}

export function ClientManager({
  clients,
  selectedClientId,
  onSelectClient,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  canAddMore,
}: ClientManagerProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [newClientName, setNewClientName] = useState('');
  const [newClientRate, setNewClientRate] = useState('');

  const handleAddClient = () => {
    if (!newClientName.trim()) return;
    const rate = newClientRate ? parseFloat(newClientRate) : null;
    onAddClient(newClientName.trim(), rate);
    setNewClientName('');
    setNewClientRate('');
    setIsAddDialogOpen(false);
  };

  const handleUpdateClient = () => {
    if (!editingClient || !newClientName.trim()) return;
    const rate = newClientRate ? parseFloat(newClientRate) : null;
    onUpdateClient(editingClient.id, { name: newClientName.trim(), hourly_rate: rate });
    setEditingClient(null);
    setNewClientName('');
    setNewClientRate('');
  };

  const startEditing = (client: Client) => {
    setEditingClient(client);
    setNewClientName(client.name);
    setNewClientRate(client.hourly_rate?.toString() || '');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Clients</CardTitle>
        <CardDescription>
          Manage your clients and their billing rates
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {clients.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No clients yet. Add your first client to start tracking work.
          </p>
        ) : (
          <div className="space-y-2">
            {clients.map(client => (
              <div
                key={client.id}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                  selectedClientId === client.id
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
                onClick={() => onSelectClient(client.id)}
              >
                <div>
                  <p className="font-medium">{client.name}</p>
                  {client.hourly_rate && (
                    <p className="text-sm text-muted-foreground">
                      ${client.hourly_rate}/hr
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      startEditing(client);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteClient(client.id);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              className="w-full"
              disabled={!canAddMore}
            >
              {canAddMore ? 'Add Client' : 'Upgrade to add more clients'}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Client</DialogTitle>
              <DialogDescription>
                Enter the client details. Hourly rate is optional.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="client-name">Client Name</Label>
                <Input
                  id="client-name"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g., Acme Corp"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hourly-rate">Hourly Rate (optional)</Label>
                <Input
                  id="hourly-rate"
                  type="number"
                  value={newClientRate}
                  onChange={(e) => setNewClientRate(e.target.value)}
                  placeholder="e.g., 75"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddClient} disabled={!newClientName.trim()}>
                Add Client
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={!!editingClient} onOpenChange={(open) => !open && setEditingClient(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Client</DialogTitle>
              <DialogDescription>
                Update the client details.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-client-name">Client Name</Label>
                <Input
                  id="edit-client-name"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g., Acme Corp"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-hourly-rate">Hourly Rate (optional)</Label>
                <Input
                  id="edit-hourly-rate"
                  type="number"
                  value={newClientRate}
                  onChange={(e) => setNewClientRate(e.target.value)}
                  placeholder="e.g., 75"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingClient(null)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateClient} disabled={!newClientName.trim()}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
