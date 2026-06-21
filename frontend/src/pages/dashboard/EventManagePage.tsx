import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, X, Clock } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GlassCard, LoadingSpinner, Button, Badge } from '@/components/ui';
import { useAuthStore } from '@/stores/auth.store';
import { api, ApiResponse } from '@/lib/api';
import { Submission } from '@/types';

interface QueueItem {
  id: string;
  queue_position: number;
  submission: Submission;
}

export function ApprovalQueuePage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { token } = useAuthStore();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadQueue();
    const interval = setInterval(loadQueue, 10000);
    return () => clearInterval(interval);
  }, [eventId, token]);

  async function loadQueue() {
    try {
      const res = await api.get<ApiResponse<QueueItem[]>>(`/api/submissions/${eventId}/queue`, token!);
      setQueue(res.data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(submissionId: string) {
    setProcessing(true);
    try {
      await api.post(`/api/submissions/${eventId}/approve/${submissionId}`, {}, token!);
      await loadQueue();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleReject(submissionId: string) {
    const reason = prompt('Rejection reason (optional):');
    setProcessing(true);
    try {
      await api.post(`/api/submissions/${eventId}/reject/${submissionId}`, { reason }, token!);
      await loadQueue();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setProcessing(false);
    }
  }

  const current = queue[0];

  if (loading) return <DashboardLayout title="Approval Queue"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Approval Queue">
      <div className="mb-6 flex items-center gap-4">
        <Badge variant="warning">{queue.length} pending</Badge>
        <p className="text-white/50 text-sm">Process submissions in chronological order</p>
      </div>

      {queue.length === 0 ? (
        <GlassCard>
          <p className="text-center text-white/50 py-12">No pending submissions. Queue is clear!</p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {/* Current item - highlighted */}
          {current && (
            <GlassCard className="border-brand-500/30 ring-1 ring-brand-500/20">
              <div className="flex items-center gap-2 mb-4">
                <Clock size={16} className="text-brand-400" />
                <span className="text-sm font-medium text-brand-300">Current — Post #{current.queue_position}</span>
              </div>

              <SubmissionPreview submission={current.submission} />

              <div className="flex gap-3 mt-6">
                <Button onClick={() => handleApprove(current.submission.id)} loading={processing} className="flex-1">
                  <Check size={18} /> Approve
                </Button>
                <Button variant="danger" onClick={() => handleReject(current.submission.id)} loading={processing} className="flex-1">
                  <X size={18} /> Reject
                </Button>
              </div>
            </GlassCard>
          )}

          {/* Upcoming queue */}
          {queue.slice(1).map((item) => (
            <GlassCard key={item.id} className="opacity-50">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm text-white/40">Post #{item.queue_position} — Waiting</span>
              </div>
              <SubmissionPreview submission={item.submission} compact />
            </GlassCard>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

function SubmissionPreview({ submission, compact }: { submission: Submission; compact?: boolean }) {
  return (
    <div>
      {submission.contributor_name && (
        <p className="text-sm text-white/60 mb-2">By {submission.contributor_name}</p>
      )}
      {submission.text_content && (
        <p className={`${compact ? 'text-sm' : 'text-base'} mb-3`}>{submission.text_content}</p>
      )}
      {submission.media_urls?.length > 0 && (
        <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-3'} gap-2`}>
          {submission.media_urls.map((url, i) => (
            <div key={i} className="aspect-square rounded-lg overflow-hidden bg-white/5">
              {url.match(/\.(mp4|webm|mov)$/i) ? (
                <video src={url} className="w-full h-full object-cover" muted />
              ) : (
                <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
              )}
            </div>
          ))}
        </div>
      )}
      <Badge variant="info" >{submission.content_type}</Badge>
    </div>
  );
}

export function EventManagePage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { token } = useAuthStore();
  const [event, setEvent] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    api.get<ApiResponse<Record<string, unknown>>>(`/api/events/${eventId}`, token!).then((res) => {
      setEvent(res.data || null);
    });
  }, [eventId, token]);

  if (!event) return <DashboardLayout title="Event"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title={(event.name as string) || 'Event'}>
      <div className="grid md:grid-cols-2 gap-6">
        <GlassCard>
          <h3 className="font-semibold mb-4">Event Details</h3>
          <dl className="space-y-3 text-sm">
            <div><dt className="text-white/40">Status</dt><dd className="capitalize">{event.status as string}</dd></div>
            <div><dt className="text-white/40">Slug</dt><dd>/{event.slug as string}</dd></div>
            <div><dt className="text-white/40">Hashtag</dt><dd>#{(event.hashtag as string) || '—'}</dd></div>
            <div><dt className="text-white/40">Views</dt><dd>{event.view_count as number}</dd></div>
          </dl>
        </GlassCard>

        <GlassCard>
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="space-y-2">
            <a href={`/dashboard/events/${eventId}/queue`} className="block btn-secondary text-center">Approval Queue</a>
            <a href={`/event/${event.slug}`} target="_blank" className="block btn-secondary text-center">Open Live Wall</a>
            <a href={`/submit/${event.slug}`} target="_blank" className="block btn-secondary text-center">Submission Page</a>
          </div>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}

export function QRCodePage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { token } = useAuthStore();
  const [event, setEvent] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    api.get<ApiResponse<Record<string, unknown>>>(`/api/events/${eventId}`, token!).then((res) => {
      setEvent(res.data || null);
    });
  }, [eventId, token]);

  if (!event) return <DashboardLayout title="QR Code"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="QR Code">
      <GlassCard className="max-w-md mx-auto text-center">
        {typeof event.qr_code_url === 'string' && event.qr_code_url && (
          <img src={event.qr_code_url} alt="Event QR Code" className="mx-auto w-64 h-64 rounded-xl" />
        )}
        <p className="mt-4 font-semibold">{event.name as string}</p>
        <p className="text-white/50 text-sm mt-2 break-all">{event.submission_url as string}</p>
        <Button className="mt-6" onClick={() => {
          const link = document.createElement('a');
          link.href = event.qr_code_url as string;
          link.download = `${event.slug}-qr.png`;
          link.click();
        }}>
          Download QR Code
        </Button>
      </GlassCard>
    </DashboardLayout>
  );
}
