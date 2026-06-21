import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Image, Video, FileText, CheckCircle, Send } from 'lucide-react';
import { AnimatedBackground, Button, Input, GlassCard } from '@/components/ui';
import { api, ApiResponse } from '@/lib/api';
import { Event } from '@/types';

export function SubmitPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [textContent, setTextContent] = useState('');
  const [contributorName, setContributorName] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!slug) return;
    api.get<ApiResponse<Event>>(`/api/events/public/${slug}`).then((res) => {
      setEvent(res.data || null);
    }).catch(() => setError('Event not found'));
  }, [slug]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textContent && files.length === 0) {
      setError('Please add text or media');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('textContent', textContent);
      formData.append('contributorName', contributorName);
      files.forEach((file) => formData.append('media', file));

      const res = await api.post<ApiResponse<unknown>>(`/api/submissions/${slug}`, formData);
      setSubmitted(true);
      setMessage(res.message || 'Your content has been submitted successfully and is waiting for approval.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (error && !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <AnimatedBackground />
        <p className="text-white/50 relative z-10">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-6">
      <AnimatedBackground />

      <div className="max-w-lg mx-auto relative z-10">
        {/* Event header */}
        {event && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            {event.logo_url && (
              <img src={event.logo_url} alt={event.name} className="h-16 mx-auto mb-4 object-contain" />
            )}
            <h1 className="text-2xl font-bold">{event.name}</h1>
            {event.hashtag && (
              <p className="text-brand-400 mt-1">#{event.hashtag}</p>
            )}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <GlassCard className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Submitted!</h2>
                <p className="text-white/60">{message}</p>
                <Button
                  variant="secondary"
                  className="mt-6"
                  onClick={() => {
                    setSubmitted(false);
                    setTextContent('');
                    setFiles([]);
                    setContributorName('');
                  }}
                >
                  Submit Another
                </Button>
              </GlassCard>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <GlassCard>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <Input
                    label="Your Name (optional)"
                    placeholder="Enter your name"
                    value={contributorName}
                    onChange={setContributorName}
                  />

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-white/70">Message</label>
                    <textarea
                      className="input-field min-h-[120px] resize-none"
                      placeholder="Share your experience..."
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                    />
                  </div>

                  {/* Media upload */}
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-2">Media</label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-white/10 rounded-xl p-8 text-center cursor-pointer hover:border-brand-500/50 transition-colors"
                    >
                      <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
                      <p className="text-white/50 text-sm">Tap to upload photos, videos, or files</p>
                      <div className="flex justify-center gap-4 mt-3">
                        <Image size={16} className="text-white/30" />
                        <Video size={16} className="text-white/30" />
                        <FileText size={16} className="text-white/30" />
                      </div>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                    {files.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {files.map((file, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm text-white/60 bg-white/5 rounded-lg px-3 py-2">
                            <FileText size={14} />
                            {file.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                      {error}
                    </div>
                  )}

                  <Button type="submit" loading={loading} className="w-full">
                    <Send size={18} /> Submit Content
                  </Button>
                </form>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
