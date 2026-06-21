import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GlassCard, LoadingSpinner, Badge, Button } from '@/components/ui';
import { useAuthStore } from '@/stores/auth.store';
import { api, ApiResponse } from '@/lib/api';
import { Client } from '@/types';
import { Plus } from 'lucide-react';

export function ClientsPage() {
  const { token } = useAuthStore();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', slug: '', contact_email: '' });

  useEffect(() => {
    loadClients();
  }, [token]);

  async function loadClients() {
    try {
      const res = await api.get<ApiResponse<Client[]>>('/api/clients', token!);
      setClients(res.data || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/api/clients', newClient, token!);
    setShowCreate(false);
    setNewClient({ name: '', slug: '', contact_email: '' });
    loadClients();
  }

  if (loading) return <DashboardLayout title="Clients"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Clients">
      <div className="flex justify-between items-center mb-6">
        <p className="text-white/50">{clients.length} clients</p>
        <Button onClick={() => setShowCreate(true)}><Plus size={18} /> Add Client</Button>
      </div>

      {showCreate && (
        <GlassCard className="mb-6">
          <form onSubmit={handleCreate} className="grid md:grid-cols-2 gap-4">
            <input className="input-field" placeholder="Client Name" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} required />
            <input className="input-field" placeholder="Slug" value={newClient.slug} onChange={(e) => setNewClient({ ...newClient, slug: e.target.value })} />
            <input className="input-field" placeholder="Contact Email" value={newClient.contact_email} onChange={(e) => setNewClient({ ...newClient, contact_email: e.target.value })} />
            <div className="flex gap-2">
              <Button type="submit">Create</Button>
              <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clients.map((client) => (
          <GlassCard key={client.id} hover>
            <div className="flex items-center gap-3 mb-3">
              {client.logo_url ? (
                <img src={client.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold" style={{ background: client.primary_color }}>
                  {client.name[0]}
                </div>
              )}
              <div>
                <h3 className="font-semibold">{client.name}</h3>
                <p className="text-white/40 text-sm">{client.slug}</p>
              </div>
            </div>
            <Badge variant={client.is_active ? 'success' : 'danger'}>
              {client.is_active ? 'Active' : 'Inactive'}
            </Badge>
          </GlassCard>
        ))}
      </div>
    </DashboardLayout>
  );
}
