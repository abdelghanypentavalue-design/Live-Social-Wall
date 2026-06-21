import { api, ApiResponse } from './api';
import { useAuthStore } from '@/stores/auth.store';
import type { UserRole } from '@/stores/auth.store';

export interface LoginResult {
  user: {
    id: string;
    email: string;
    role: UserRole;
    clientId?: string;
    fullName?: string;
  };
  token: string;
  mode: 'local' | 'supabase';
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const res = await api.post<ApiResponse<LoginResult>>('/api/auth/login', { email, password });
  if (!res.data) throw new Error(res.error || 'Login failed');
  return res.data;
}

export async function getAuthConfig(): Promise<{ mode: string; supabaseConfigured: boolean }> {
  const res = await api.get<ApiResponse<{ mode: string; supabaseConfigured: boolean }>>('/api/auth/config');
  return res.data || { mode: 'local', supabaseConfigured: false };
}

export function signOut(): void {
  useAuthStore.getState().clearAuth();
}
