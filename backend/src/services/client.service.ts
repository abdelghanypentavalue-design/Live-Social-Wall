import { config } from '../config/index.js';
import { localStore } from '../dev/local-store.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { Client, AuthUser } from '../types/index.js';
import { createAuditLog } from './audit.service.js';

export class ClientService {
  async list(user: AuthUser): Promise<Client[]> {
    if (config.useLocalDev) {
      if (user.role !== 'super_admin' && user.clientId) {
        return localStore.listClients(user.clientId);
      }
      return localStore.listClients();
    }

    const supabase = getSupabaseAdmin();
    let query = supabase.from('clients').select('*').order('created_at', { ascending: false });

    if (user.role !== 'super_admin' && user.clientId) {
      query = query.eq('id', user.clientId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  async getById(id: string): Promise<Client | null> {
    if (config.useLocalDev) return localStore.getClient(id);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('clients').select('*').eq('id', id).single();
    if (error) return null;
    return data;
  }

  async create(input: Partial<Client>, userId: string): Promise<Client> {
    if (config.useLocalDev) {
      const slug = input.slug || input.name?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || '';
      return localStore.createClient({ ...input, slug });
    }

    const supabase = getSupabaseAdmin();
    const slug = input.slug || input.name?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || '';

    const { data, error } = await supabase
      .from('clients')
      .insert({
        name: input.name,
        slug,
        logo_url: input.logo_url,
        primary_color: input.primary_color || '#4C1D95',
        secondary_color: input.secondary_color || '#7C3AED',
        accent_color: input.accent_color || '#A78BFA',
        theme: input.theme || {},
        typography: input.typography || {},
        contact_email: input.contact_email,
        contact_phone: input.contact_phone,
        settings: input.settings || {},
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await createAuditLog({
      userId,
      action: 'client.create',
      entityType: 'client',
      entityId: data.id,
      clientId: data.id,
      newValues: data as unknown as Record<string, unknown>,
    });

    return data;
  }

  async update(id: string, input: Partial<Client>, userId: string): Promise<Client> {
    if (config.useLocalDev) return localStore.updateClient(id, input);

    const supabase = getSupabaseAdmin();
    const existing = await this.getById(id);
    if (!existing) throw new Error('Client not found');

    const { data, error } = await supabase
      .from('clients')
      .update({
        name: input.name,
        logo_url: input.logo_url,
        primary_color: input.primary_color,
        secondary_color: input.secondary_color,
        accent_color: input.accent_color,
        theme: input.theme,
        typography: input.typography,
        contact_email: input.contact_email,
        is_active: input.is_active,
        settings: input.settings,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    await createAuditLog({
      userId,
      action: 'client.update',
      entityType: 'client',
      entityId: id,
      clientId: id,
      oldValues: existing as unknown as Record<string, unknown>,
      newValues: data as unknown as Record<string, unknown>,
    });

    return data;
  }

  async delete(id: string, userId: string): Promise<void> {
    if (config.useLocalDev) {
      localStore.deleteClient(id);
      return;
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) throw new Error(error.message);

    await createAuditLog({
      userId,
      action: 'client.delete',
      entityType: 'client',
      entityId: id,
      clientId: id,
    });
  }
}

export const clientService = new ClientService();
