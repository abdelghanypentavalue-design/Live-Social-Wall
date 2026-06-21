import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, FileText, Eye, TrendingUp, ArrowUpRight } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GlassCard, LoadingSpinner, Badge } from '@/components/ui';
import { useAuthStore } from '@/stores/auth.store';
import { api, ApiResponse } from '@/lib/api';
import { PlatformAnalytics, Event } from '@/types';

export function DashboardOverview() {
  const { token, isSuperAdmin } = useAuthStore();
  const [platformStats, setPlatformStats] = useState<PlatformAnalytics | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const eventsRes = await api.get<ApiResponse<Event[]>>('/api/events', token!);
        setEvents(eventsRes.data || []);

        if (isSuperAdmin()) {
          const statsRes = await api.get<ApiResponse<PlatformAnalytics>>('/api/analytics/platform', token!);
          setPlatformStats(statsRes.data || null);
        }
      } catch {
        // handle silently for demo
      } finally {
        setLoading(false);
      }
    }
    if (token) load();
  }, [token, isSuperAdmin]);

  if (loading) return <DashboardLayout title="Overview"><LoadingSpinner /></DashboardLayout>;

  const activeEvents = events.filter((e) => e.status === 'active');

  const stats = [
    {
      label: 'Total Clients',
      value: platformStats?.totalClients ?? '—',
      icon: Users,
      color: 'from-brand-500 to-brand-700',
      show: isSuperAdmin(),
    },
    {
      label: 'Total Events',
      value: platformStats?.totalEvents ?? events.length,
      icon: Calendar,
      color: 'from-violet-500 to-purple-700',
      show: true,
    },
    {
      label: 'Total Content',
      value: platformStats?.totalContent ?? '—',
      icon: FileText,
      color: 'from-indigo-500 to-blue-700',
      show: true,
    },
    {
      label: 'Total Views',
      value: platformStats?.totalViews ?? events.reduce((s, e) => s + e.view_count, 0),
      icon: Eye,
      color: 'from-fuchsia-500 to-pink-700',
      show: true,
    },
  ];

  return (
    <DashboardLayout title="Overview">
      <div className="space-y-8">
        {/* Stats grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.filter((s) => s.show).map((stat, i) => (
            <GlassCard key={stat.label} delay={i * 0.05}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-white/50 text-sm">{stat.label}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color}`}>
                  <stat.icon size={20} />
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Active events */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Active Events</h3>
            <Link to="/dashboard/events" className="text-brand-400 text-sm hover:text-brand-300 flex items-center gap-1">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          {activeEvents.length === 0 ? (
            <GlassCard>
              <p className="text-white/50 text-center py-8">No active events. Create one to get started.</p>
            </GlassCard>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeEvents.slice(0, 6).map((event) => (
                <GlassCard key={event.id} hover>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold">{event.name}</h4>
                      <p className="text-white/40 text-sm">#{event.hashtag || event.slug}</p>
                    </div>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Link
                      to={`/event/${event.slug}`}
                      target="_blank"
                      className="flex-1 text-center py-2 rounded-lg bg-brand-600/30 text-sm hover:bg-brand-600/50 transition-colors"
                    >
                      Live Wall
                    </Link>
                    <Link
                      to={`/dashboard/events/${event.id}`}
                      className="flex-1 text-center py-2 rounded-lg bg-white/5 text-sm hover:bg-white/10 transition-colors"
                    >
                      Manage
                    </Link>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>

        {/* Growth chart placeholder */}
        {isSuperAdmin() && platformStats?.growthMetrics && (
          <GlassCard>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={20} className="text-brand-400" />
              <h3 className="text-lg font-semibold">Platform Growth</h3>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {platformStats.growthMetrics.map((m) => (
                <div key={m.period} className="text-center">
                  <div
                    className="mx-auto w-full max-w-[40px] bg-gradient-to-t from-brand-600 to-brand-400 rounded-t-lg"
                    style={{ height: `${Math.max(20, (m.content / (platformStats.totalContent || 1)) * 120)}px` }}
                  />
                  <p className="text-xs text-white/40 mt-2">{m.period}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>
    </DashboardLayout>
  );
}
