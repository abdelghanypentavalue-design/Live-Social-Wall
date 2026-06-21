import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useEventWebSocket } from '@/hooks/useWebSocket';
import { subscribeToSubmissions } from '@/lib/supabase';
import { api, ApiResponse } from '@/lib/api';
import { Event, Submission } from '@/types';

export function LiveWallPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isKiosk = searchParams.get('kiosk') === 'true';
  const isFullscreen = searchParams.get('fullscreen') === 'true';

  const [event, setEvent] = useState<Event | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const { on, connected } = useEventWebSocket(event?.id);

  useEffect(() => {
    if (isKiosk || isFullscreen) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, [isKiosk, isFullscreen]);

  useEffect(() => {
    if (!slug) return;

    async function load() {
      try {
        const res = await api.get<ApiResponse<{ event: Event; submissions: Submission[] }>>(
          `/api/submissions/${slug}/wall`
        );
        setEvent(res.data?.event || null);
        setSubmissions(res.data?.submissions || []);
      } catch {
        // Try public event endpoint
        const eventRes = await api.get<ApiResponse<Event>>(`/api/events/public/${slug}`);
        setEvent(eventRes.data || null);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [slug]);

  useEffect(() => {
    if (!event?.id) return;

    on('new_content', (payload) => {
      const submission = payload as Submission;
      setSubmissions((prev) => {
        if (prev.some((s) => s.id === submission.id)) return prev;
        return [submission, ...prev];
      });
    });

    const channel = subscribeToSubmissions(event.id, (payload) => {
      const record = (payload as { new: Submission }).new;
      if (record && ['approved', 'pinned', 'featured'].includes(record.status)) {
        setSubmissions((prev) => {
          if (prev.some((s) => s.id === record.id)) {
            return prev.map((s) => (s.id === record.id ? record : s));
          }
          return [record, ...prev];
        });
      }
    });

    return () => {
      channel.unsubscribe();
    };
  }, [event?.id, on]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: event?.colors?.background || '#0F0A1A' }}>
        <div className="w-12 h-12 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <p className="text-white/50">Event not found</p>
      </div>
    );
  }

  const orientation = event.wall_settings?.orientation || 'landscape';
  const primaryColor = event.colors?.primary || '#4C1D95';

  return (
    <div
      className={`${isKiosk ? 'kiosk-mode' : ''} min-h-screen overflow-hidden relative`}
      style={{ background: event.colors?.background || '#0F0A1A' }}
    >
      {/* Event frame overlay */}
      {event.frame_url && (
        <div
          className="absolute inset-0 pointer-events-none z-20"
          style={{
            backgroundImage: `url(${event.frame_url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Header branding */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4">
          {event.logo_url && (
            <img src={event.logo_url} alt={event.name} className="h-10 object-contain" />
          )}
          <div>
            <h1 className="font-bold text-lg">{event.name}</h1>
            {event.wall_settings?.showHashtag && event.hashtag && (
              <p className="text-sm opacity-60">#{event.hashtag}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'} animate-pulse`} />
          <span className="text-xs opacity-50">LIVE</span>
        </div>
      </header>

      {/* Masonry wall */}
      <div className={`relative z-10 px-4 pb-4 ${orientation === 'portrait' ? 'columns-2' : 'columns-3 lg:columns-4 xl:columns-5'} gap-4`}>
        <AnimatePresence mode="popLayout">
          {submissions.map((submission, index) => (
            <WallCard key={submission.id} submission={submission} index={index} primaryColor={primaryColor} />
          ))}
        </AnimatePresence>
      </div>

      {submissions.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
          >
            <p className="text-2xl font-bold opacity-30">Waiting for content...</p>
            <p className="text-sm opacity-20 mt-2">Share using #{event.hashtag || event.slug}</p>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function WallCard({
  submission,
  index,
  primaryColor,
}: {
  submission: Submission;
  index: number;
  primaryColor: string;
}) {
  const isPinned = submission.is_pinned;
  const isFeatured = submission.is_featured;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.5, delay: index * 0.05 }}
      className={`break-inside-avoid mb-4 rounded-2xl overflow-hidden relative ${
        isPinned ? 'ring-2 ring-amber-400' : isFeatured ? 'ring-2 ring-brand-400' : ''
      }`}
      style={{ boxShadow: `0 8px 32px ${primaryColor}20` }}
    >
      {submission.media_urls?.map((url, i) => {
        const isVideo = url.match(/\.(mp4|webm|mov)$/i);
        return isVideo ? (
          <video
            key={i}
            src={url}
            autoPlay
            muted
            loop
            playsInline
            className="w-full object-cover"
          />
        ) : (
          <img key={i} src={url} alt="" className="w-full object-cover" loading="lazy" />
        );
      })}

      {submission.text_content && (
        <div className="p-4 bg-white/5 backdrop-blur-sm">
          <p className="text-sm leading-relaxed">{submission.text_content}</p>
        </div>
      )}

      {submission.contributor_name && (
        <div className="px-4 py-2 text-xs opacity-50 border-t border-white/5">
          {submission.contributor_name}
        </div>
      )}

      {(isPinned || isFeatured) && (
        <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
          isPinned ? 'bg-amber-500/80' : 'bg-brand-500/80'
        }`}>
          {isPinned ? 'Pinned' : 'Featured'}
        </div>
      )}
    </motion.div>
  );
}
