import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GlassCard, LoadingSpinner } from '@/components/ui';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAuthStore } from '@/stores/auth.store';
import { api, ApiResponse } from '@/lib/api';
import { AnalyticsSummary, PlatformAnalytics, Event } from '@/types';

const COLORS = ['#7C3AED', '#A78BFA', '#C4B5FD', '#DDD6FE', '#EDE9FE', '#4C1D95'];

export function AnalyticsPage() {
  const { token, isSuperAdmin } = useAuthStore();
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const [platformAnalytics, setPlatformAnalytics] = useState<PlatformAnalytics | null>(null);
  const [eventAnalytics, setEventAnalytics] = useState<AnalyticsSummary | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState(eventId || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [token, selectedEvent]);

  async function loadData() {
    setLoading(true);
    try {
      const eventsRes = await api.get<ApiResponse<Event[]>>('/api/events', token!);
      setEvents(eventsRes.data || []);

      if (isSuperAdmin()) {
        const res = await api.get<ApiResponse<PlatformAnalytics>>('/api/analytics/platform', token!);
        setPlatformAnalytics(res.data || null);
      }

      if (selectedEvent) {
        const res = await api.get<ApiResponse<AnalyticsSummary>>(`/api/analytics/event/${selectedEvent}`, token!);
        setEventAnalytics(res.data || null);
      } else {
        setEventAnalytics(null);
      }
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <DashboardLayout title="Analytics"><LoadingSpinner /></DashboardLayout>;

  const mediaData = eventAnalytics
    ? Object.entries(eventAnalytics.mediaTypeBreakdown).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <DashboardLayout title="Analytics">
      <div className="mb-6 max-w-sm">
        <Dropdown
          label="View analytics for"
          value={selectedEvent}
          onChange={setSelectedEvent}
          placeholder="Platform Overview"
          options={events.map((e) => ({ value: e.id, label: e.name }))}
        />
      </div>

      {selectedEvent && eventAnalytics ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total', value: eventAnalytics.totalContent },
              { label: 'Approved', value: eventAnalytics.approvedContent },
              { label: 'Rejected', value: eventAnalytics.rejectedContent },
              { label: 'Pending', value: eventAnalytics.pendingContent },
            ].map((s) => (
              <GlassCard key={s.label}>
                <p className="text-white/50 text-sm">{s.label}</p>
                <p className="text-3xl font-bold">{s.value}</p>
              </GlassCard>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <GlassCard>
              <h3 className="font-semibold mb-4">Uploads Per Day</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={eventAnalytics.uploadsPerDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis dataKey="day" stroke="#ffffff40" fontSize={12} />
                  <YAxis stroke="#ffffff40" fontSize={12} />
                  <Tooltip contentStyle={{ background: '#1A1225', border: '1px solid #ffffff10' }} />
                  <Line type="monotone" dataKey="count" stroke="#7C3AED" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </GlassCard>

            <GlassCard>
              <h3 className="font-semibold mb-4">Media Breakdown</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={mediaData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                    {mediaData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1A1225', border: '1px solid #ffffff10' }} />
                </PieChart>
              </ResponsiveContainer>
            </GlassCard>
          </div>

          <GlassCard>
            <h3 className="font-semibold mb-4">Top Contributors</h3>
            <div className="space-y-3">
              {eventAnalytics.topContributors.map((c, i) => (
                <div key={c.name} className="flex items-center justify-between">
                  <span className="text-sm">{i + 1}. {c.name}</span>
                  <span className="text-brand-400 font-medium">{c.count} submissions</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      ) : platformAnalytics ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Clients', value: platformAnalytics.totalClients },
              { label: 'Events', value: platformAnalytics.totalEvents },
              { label: 'Content', value: platformAnalytics.totalContent },
              { label: 'Views', value: platformAnalytics.totalViews },
            ].map((s) => (
              <GlassCard key={s.label}>
                <p className="text-white/50 text-sm">{s.label}</p>
                <p className="text-3xl font-bold">{s.value}</p>
              </GlassCard>
            ))}
          </div>

          <GlassCard>
            <h3 className="font-semibold mb-4">Platform Growth</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={platformAnalytics.growthMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="period" stroke="#ffffff40" fontSize={12} />
                <YAxis stroke="#ffffff40" fontSize={12} />
                <Tooltip contentStyle={{ background: '#1A1225', border: '1px solid #ffffff10' }} />
                <Bar dataKey="events" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                <Bar dataKey="content" fill="#A78BFA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </GlassCard>
        </div>
      ) : (
        <GlassCard>
          <p className="text-center text-white/50 py-8">Select an event to view analytics</p>
        </GlassCard>
      )}
    </DashboardLayout>
  );
}
