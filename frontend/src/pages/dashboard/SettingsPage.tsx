import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GlassCard } from '@/components/ui';

export function SettingsPage() {
  return (
    <DashboardLayout title="Settings">
      <GlassCard className="max-w-2xl">
        <h3 className="font-semibold mb-4">Social Integrations</h3>
        <p className="text-white/50 text-sm mb-4">
          Connect social platforms to pull content into your live walls. Integrations are configured per event.
        </p>
        <div className="flex flex-wrap gap-2">
          {['Instagram', 'Facebook', 'TikTok', 'X (Twitter)', 'LinkedIn'].map((p) => (
            <span key={p} className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-white/70">
              {p}
            </span>
          ))}
        </div>
        <p className="text-white/40 text-xs mt-6">Coming soon — provider architecture is ready for future releases.</p>
      </GlassCard>
    </DashboardLayout>
  );
}
