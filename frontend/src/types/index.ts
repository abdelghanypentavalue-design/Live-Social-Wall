export interface Event {
  id: string;
  client_id: string;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  frame_url?: string;
  frame_config?: Record<string, unknown>;
  hashtag?: string;
  theme?: Record<string, unknown>;
  colors: Record<string, string>;
  event_url?: string;
  submission_url?: string;
  qr_code_url?: string;
  status: 'draft' | 'active' | 'paused' | 'ended' | 'archived';
  start_date?: string;
  end_date?: string;
  auto_approval_minutes: number;
  wall_settings: {
    orientation: 'landscape' | 'portrait';
    layout: 'masonry' | 'grid' | 'carousel';
    animationSpeed: 'slow' | 'normal' | 'fast';
    showHashtag: boolean;
  };
  branding?: Record<string, unknown>;
  archive_url?: string;
  view_count: number;
  created_at: string;
}

export interface Submission {
  id: string;
  event_id: string;
  queue_position: number;
  content_type: 'text' | 'image' | 'video' | 'gif' | 'audio' | 'document' | 'mixed';
  status: string;
  text_content?: string;
  media_urls: string[];
  thumbnail_url?: string;
  contributor_name?: string;
  is_pinned: boolean;
  is_featured: boolean;
  approved_at?: string;
  created_at: string;
}

export interface Client {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  is_active: boolean;
  created_at: string;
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
  mediaTypeBreakdown: Record<string, number>;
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
