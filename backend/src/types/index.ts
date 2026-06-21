export type UserRole = 'super_admin' | 'client_admin' | 'event_admin' | 'viewer';
export type EventStatus = 'draft' | 'active' | 'paused' | 'ended' | 'archived';
export type ContentStatus = 'pending' | 'approved' | 'rejected' | 'scheduled' | 'pinned' | 'featured';
export type ContentType = 'text' | 'image' | 'video' | 'gif' | 'audio' | 'document' | 'mixed';
export type MediaSource = 'submission' | 'instagram' | 'facebook' | 'tiktok' | 'twitter' | 'linkedin';

export interface Profile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  role: UserRole;
  client_id?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  theme: Record<string, unknown>;
  typography: Record<string, unknown>;
  contact_email?: string;
  contact_phone?: string;
  is_active: boolean;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  client_id: string;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  frame_url?: string;
  frame_config: Record<string, unknown>;
  hashtag?: string;
  theme: Record<string, unknown>;
  colors: Record<string, string>;
  event_url?: string;
  submission_url?: string;
  qr_code_url?: string;
  status: EventStatus;
  start_date?: string;
  end_date?: string;
  auto_approval_minutes: number;
  moderation_rules: Record<string, unknown>;
  wall_settings: WallSettings;
  branding: Record<string, unknown>;
  archive_url?: string;
  archived_at?: string;
  view_count: number;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface WallSettings {
  orientation: 'landscape' | 'portrait';
  layout: 'masonry' | 'grid' | 'carousel';
  animationSpeed: 'slow' | 'normal' | 'fast';
  showHashtag: boolean;
}

export interface Submission {
  id: string;
  event_id: string;
  queue_position: number;
  content_type: ContentType;
  status: ContentStatus;
  text_content?: string;
  media_urls: string[];
  thumbnail_url?: string;
  contributor_name?: string;
  contributor_email?: string;
  media_source: MediaSource;
  metadata: Record<string, unknown>;
  rejection_reason?: string;
  approved_at?: string;
  auto_approved: boolean;
  is_pinned: boolean;
  is_featured: boolean;
  pin_expires_at?: string;
  feature_expires_at?: string;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface ApprovalQueueItem {
  id: string;
  event_id: string;
  submission_id: string;
  queue_position: number;
  is_current: boolean;
  processed_at?: string;
  created_at?: string;
  submission?: Submission;
}

export interface AnalyticsSummary {
  totalContent: number;
  approvedContent: number;
  rejectedContent: number;
  pendingContent: number;
  activeUsers: number;
  uploadsPerHour: { hour: string; count: number }[];
  uploadsPerDay: { day: string; count: number }[];
  topContributors: { name: string; count: number }[];
  mediaTypeBreakdown: Record<ContentType, number>;
  mostActivePeriods: { period: string; count: number }[];
  viewCount: number;
}

export interface PlatformAnalytics {
  totalClients: number;
  totalEvents: number;
  totalContent: number;
  totalViews: number;
  activeEvents: number;
  growthMetrics: { period: string; clients: number; events: number; content: number }[];
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  clientId?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SocialProviderConfig {
  provider: MediaSource;
  isEnabled: boolean;
  config: Record<string, unknown>;
}

export interface ModerationResult {
  passed: boolean;
  violations: string[];
  score?: number;
}

export interface AuditLogEntry {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  eventId?: string;
  clientId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}
