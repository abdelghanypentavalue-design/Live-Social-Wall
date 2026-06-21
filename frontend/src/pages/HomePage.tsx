import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Monitor, QrCode, BarChart3, Archive } from 'lucide-react';
import { AnimatedBackground, Button, GlassCard } from '@/components/ui';

const features = [
  {
    icon: Monitor,
    title: 'Live Social Wall',
    description: 'Instagram-style dynamic walls with real-time updates for LED screens and digital signage.',
  },
  {
    icon: QrCode,
    title: 'Content Collection',
    description: 'QR codes and submission links let attendees share photos, videos, and messages instantly.',
  },
  {
    icon: BarChart3,
    title: 'Event Analytics',
    description: 'Deep insights into engagement, uploads, contributors, and peak activity periods.',
  },
  {
    icon: Archive,
    title: 'Event Archives',
    description: 'Permanent archive links preserve every moment long after your event ends.',
  },
];

export function HomePage() {
  return (
    <div className="relative min-h-screen">
      <AnimatedBackground />

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 flex items-center justify-center font-bold text-lg shadow-lg shadow-brand-900/50">
            S
          </div>
          <span className="text-xl font-bold">Shutter Studio</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-white/70 hover:text-white transition-colors font-medium">
            Sign In
          </Link>
          <Link to="/login">
            <Button>Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 px-6 pt-20 pb-32 max-w-7xl mx-auto">
        <div className="text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-8">
              <Sparkles size={16} className="text-brand-400" />
              <span className="text-sm text-white/70">Enterprise Event Technology Platform</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6">
              <span className="gradient-text">Shutter Studio</span>
              <br />
              <span className="text-white">Live Social Wall</span>
            </h1>

            <p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto leading-relaxed">
              Transform conferences, exhibitions, and corporate events with real-time social walls,
              content collection, digital signage, and permanent event archives.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/login">
                <Button size="lg">
                  Launch Dashboard
                  <ArrowRight size={20} />
                </Button>
              </Link>
              <Button variant="secondary" size="lg">
                Watch Demo
              </Button>
            </div>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="mt-20 relative"
          >
            <div className="glass-card p-2 max-w-4xl mx-auto">
              <div className="rounded-xl overflow-hidden bg-surface-light aspect-video relative">
                <div className="absolute inset-0 grid grid-cols-3 gap-2 p-4">
                  {[...Array(6)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                      className="rounded-lg bg-gradient-to-br from-brand-600/30 to-brand-900/30 border border-white/5"
                    />
                  ))}
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-brand-300 text-sm font-medium mb-1">LIVE</p>
                    <p className="text-2xl font-bold">#YourEvent2026</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -inset-4 bg-gradient-to-r from-brand-600/20 via-transparent to-brand-600/20 blur-3xl -z-10" />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 py-32 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything You Need for Live Events</h2>
          <p className="text-white/60 max-w-2xl mx-auto">
            A complete platform combining live walls, content collection, approval workflows, analytics, and archives.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <GlassCard key={feature.title} hover delay={i * 0.1}>
              <feature.icon className="w-10 h-10 text-brand-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{feature.description}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 py-32">
        <GlassCard className="max-w-4xl mx-auto text-center py-16">
          <h2 className="text-3xl font-bold mb-4">Ready to Elevate Your Next Event?</h2>
          <p className="text-white/60 mb-8 max-w-xl mx-auto">
            Join leading brands and agencies using Shutter Studio for conferences, exhibitions, and activations worldwide.
          </p>
          <Link to="/login">
            <Button size="lg">
              Get Started Today
              <ArrowRight size={20} />
            </Button>
          </Link>
        </GlassCard>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 px-6 py-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-800 flex items-center justify-center font-bold text-sm">
              S
            </div>
            <span className="font-semibold">Shutter Studio</span>
          </div>
          <p className="text-white/40 text-sm">
            &copy; {new Date().getFullYear()} Shutter Studio. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
