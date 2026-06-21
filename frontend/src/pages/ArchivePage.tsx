import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Archive, Camera, Video, FileText, Eye } from 'lucide-react';
import { AnimatedBackground, GlassCard, LoadingSpinner, Badge } from '@/components/ui';
import { api, ApiResponse } from '@/lib/api';

interface ArchiveData {
  archive_slug: string;
  archive_url: string;
  total_content: number;
  total_photos: number;
  total_videos: number;
  total_text: number;
  statistics: Record<string, unknown>;
  highlights: Array<{
    id: string;
    type: string;
    text?: string;
    media?: string[];
    contributor?: string;
  }>;
  snapshot_data: {
    event: Record<string, unknown>;
    submissions: Array<Record<string, unknown>>;
  };
}

export function ArchivePage() {
  const { slug } = useParams<{ slug: string }>();
  const [archive, setArchive] = useState<ArchiveData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    api.get<ApiResponse<ArchiveData>>(`/api/archive/${slug}`)
      .then((res) => setArchive(res.data || null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <AnimatedBackground />
        <LoadingSpinner />
      </div>
    );
  }

  if (!archive) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <AnimatedBackground />
        <p className="text-white/50 relative z-10">Archive not found</p>
      </div>
    );
  }

  const event = archive.snapshot_data?.event;

  return (
    <div className="min-h-screen py-12 px-6">
      <AnimatedBackground />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Badge variant="info"><Archive size={12} className="mr-1" /> Event Archive</Badge>
          <h1 className="text-4xl font-bold mt-4">{(event?.name as string) || slug}</h1>
          <p className="text-white/50 mt-2">Permanent archive — all approved content preserved</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {[
            { label: 'Total Content', value: archive.total_content, icon: FileText },
            { label: 'Photos', value: archive.total_photos, icon: Camera },
            { label: 'Videos', value: archive.total_videos, icon: Video },
            { label: 'Views', value: (archive.statistics as Record<string, number>)?.viewCount || 0, icon: Eye },
          ].map((stat, i) => (
            <GlassCard key={stat.label} delay={i * 0.05}>
              <stat.icon className="w-6 h-6 text-brand-400 mb-2" />
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-white/50 text-sm">{stat.label}</p>
            </GlassCard>
          ))}
        </div>

        {/* Highlights */}
        {archive.highlights?.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold mb-6">Event Highlights</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {archive.highlights.map((item, i) => (
                <GlassCard key={item.id} delay={i * 0.05}>
                  {item.media?.[0] && (
                    <img src={item.media[0]} alt="" className="w-full aspect-video object-cover rounded-xl mb-3" loading="lazy" />
                  )}
                  {item.text && <p className="text-sm">{item.text}</p>}
                  {item.contributor && <p className="text-xs text-white/40 mt-2">{item.contributor}</p>}
                </GlassCard>
              ))}
            </div>
          </div>
        )}

        {/* All content */}
        <div>
          <h2 className="text-2xl font-bold mb-6">All Content</h2>
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
            {(archive.snapshot_data?.submissions || []).map((sub, i) => (
              <motion.div
                key={sub.id as string}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                className="break-inside-avoid mb-4 rounded-xl overflow-hidden bg-white/5"
              >
                {(sub.media_urls as string[])?.map((url, j) => (
                  <img key={j} src={url} alt="" className="w-full object-cover" loading="lazy" />
                ))}
                {typeof sub.text_content === 'string' && sub.text_content && (
                  <p className="p-3 text-sm">{sub.text_content}</p>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
