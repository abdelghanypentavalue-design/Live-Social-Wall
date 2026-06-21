import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ExternalLink, QrCode, Monitor } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GlassCard, LoadingSpinner, Badge, Button } from '@/components/ui';
import { useAuthStore } from '@/stores/auth.store';
import { api, ApiResponse } from '@/lib/api';
import { Event } from '@/types';

const statusVariant: Record<string, 'success' | 'warning' | 'default' | 'info' | 'danger'> = {
  active: 'success',
  draft: 'default',
  paused: 'warning',
  ended: 'info',
  archived: 'info',
};

export function EventsPage() {
  const { token } = useAuthStore();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newEvent, setNewEvent] = useState({ name: '', slug: '', hashtag: '', client_id: '' });

  useEffect(() => {
    loadEvents();
  }, [token]);

  async function loadEvents() {
    try {
      const res = await api.get<ApiResponse<Event[]>>('/api/events', token!);
      setEvents(res.data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/events', {
        ...newEvent,
        slug: newEvent.slug || newEvent.name.toLowerCase().replace(/\s+/g, '-'),
        client_id: newEvent.client_id || '11111111-1111-1111-1111-111111111111',
        status: 'draft',
      }, token!);
      setShowCreate(false);
      setNewEvent({ name: '', slug: '', hashtag: '', client_id: '' });
      loadEvents();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  if (loading) return <DashboardLayout title="Events"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Events">
      <div className="flex justify-between items-center mb-6">
        <p className="text-white/50">{events.length} events total</p>
        <Button onClick={() => setShowCreate(true)}>
          <Plus size={18} /> Create Event
        </Button>
      </div>

      {showCreate && (
        <GlassCard className="mb-6">
          <form onSubmit={handleCreate} className="grid md:grid-cols-2 gap-4">
            <input className="input-field" placeholder="Event Name" value={newEvent.name} onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })} required />
            <input className="input-field" placeholder="Slug (e.g. vodafone2026)" value={newEvent.slug} onChange={(e) => setNewEvent({ ...newEvent, slug: e.target.value })} />
            <input className="input-field" placeholder="Hashtag" value={newEvent.hashtag} onChange={(e) => setNewEvent({ ...newEvent, hashtag: e.target.value })} />
            <div className="flex gap-2">
              <Button type="submit">Create</Button>
              <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="grid gap-4">
        {events.map((event) => (
          <GlassCard key={event.id}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-semibold">{event.name}</h3>
                  <Badge variant={statusVariant[event.status]}>{event.status}</Badge>
                </div>
                <p className="text-white/40 text-sm">/event/{event.slug}</p>
                {event.hashtag && <p className="text-brand-400 text-sm mt-1">#{event.hashtag}</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                <Link to={`/event/${event.slug}`} target="_blank" className="btn-secondary text-sm py-2 px-3">
                  <Monitor size={16} /> Wall
                </Link>
                <Link to={`/submit/${event.slug}`} target="_blank" className="btn-secondary text-sm py-2 px-3">
                  <ExternalLink size={16} /> Submit
                </Link>
                <Link to={`/dashboard/events/${event.id}/qr`} className="btn-secondary text-sm py-2 px-3">
                  <QrCode size={16} /> QR
                </Link>
                <Link to={`/dashboard/events/${event.id}`} className="btn-primary text-sm py-2 px-3">
                  Manage
                </Link>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </DashboardLayout>
  );
}
