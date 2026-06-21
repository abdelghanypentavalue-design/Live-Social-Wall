import { getSupabaseAdmin } from '../lib/supabase.js';
import { AuditLogEntry } from '../types/index.js';
import { logger } from '../lib/logger.js';

export async function createAuditLog(entry: AuditLogEntry): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('audit_logs').insert({
      user_id: entry.userId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      event_id: entry.eventId,
      client_id: entry.clientId,
      old_values: entry.oldValues,
      new_values: entry.newValues,
      ip_address: entry.ipAddress,
      user_agent: entry.userAgent,
    });
  } catch (error) {
    logger.error('Failed to create audit log', { error, entry });
  }
}

export async function recordAnalytics(
  eventId: string,
  metricType: string,
  value = 1,
  metadata: Record<string, unknown> = {},
  clientId?: string
): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('analytics_events').insert({
      event_id: eventId,
      client_id: clientId,
      metric_type: metricType,
      metric_value: value,
      metadata,
    });
  } catch (error) {
    logger.error('Failed to record analytics', { error });
  }
}
