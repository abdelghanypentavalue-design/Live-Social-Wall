import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AnimatedBackground, Button, Input, GlassCard } from '@/components/ui';
import { login } from '@/lib/auth';
import { useAuthStore } from '@/stores/auth.store';
import type { UserRole } from '@/stores/auth.store';

export function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [email, setEmail] = useState('admin@shutterstudio.com');
  const [password, setPassword] = useState('ShutterStudio2026!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);

      setAuth(
        {
          id: result.user.id,
          email: result.user.email,
          role: result.user.role as UserRole,
          clientId: result.user.clientId,
          fullName: result.user.fullName,
        },
        result.token
      );

      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <AnimatedBackground />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 flex items-center justify-center font-bold text-2xl mx-auto mb-4 shadow-lg shadow-brand-900/50">
            S
          </div>
          <h1 className="text-2xl font-bold">Welcome Back</h1>
          <p className="text-white/50 mt-2">Sign in to Shutter Studio Dashboard</p>
        </div>

        <GlassCard>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email"
              type="email"
              placeholder="admin@shutterstudio.com"
              value={email}
              onChange={setEmail}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={setPassword}
              required
            />

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>
        </GlassCard>
      </motion.div>
    </div>
  );
}
