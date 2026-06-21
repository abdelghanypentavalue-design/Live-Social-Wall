-- Shutter Studio Live Social Wall - Initial Schema
-- Run via Supabase CLI or SQL Editor

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Enums
CREATE TYPE user_role AS ENUM ('super_admin', 'client_admin', 'event_admin', 'viewer');
CREATE TYPE event_status AS ENUM ('draft', 'active', 'paused', 'ended', 'archived');
CREATE TYPE content_status AS ENUM ('pending', 'approved', 'rejected', 'scheduled', 'pinned', 'featured');
CREATE TYPE content_type AS ENUM ('text', 'image', 'video', 'gif', 'audio', 'document', 'mixed');
CREATE TYPE media_source AS ENUM ('submission', 'instagram', 'facebook', 'tiktok', 'twitter', 'linkedin');

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'viewer',
  client_id UUID,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Clients
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  primary_color TEXT DEFAULT '#4C1D95',
  secondary_color TEXT DEFAULT '#7C3AED',
  accent_color TEXT DEFAULT '#A78BFA',
  theme JSONB DEFAULT '{}',
  typography JSONB DEFAULT '{}',
  contact_email TEXT,
  contact_phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  settings JSONB DEFAULT '{}',
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE profiles ADD CONSTRAINT profiles_client_id_fkey
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL;

-- Events (Room-based isolation)
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,
  frame_url TEXT,
  frame_config JSONB DEFAULT '{}',
  hashtag TEXT,
  theme JSONB DEFAULT '{}',
  colors JSONB DEFAULT '{"primary":"#4C1D95","secondary":"#7C3AED","accent":"#A78BFA","background":"#0F0A1A"}',
  event_url TEXT,
  submission_url TEXT,
  qr_code_url TEXT,
  status event_status NOT NULL DEFAULT 'draft',
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  auto_approval_minutes INTEGER DEFAULT 10,
  moderation_rules JSONB DEFAULT '{}',
  wall_settings JSONB DEFAULT '{"orientation":"landscape","layout":"masonry","animationSpeed":"normal","showHashtag":true}',
  branding JSONB DEFAULT '{}',
  archive_url TEXT,
  archived_at TIMESTAMPTZ,
  view_count BIGINT DEFAULT 0,
  settings JSONB DEFAULT '{}',
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_client_id ON events(client_id);
CREATE INDEX idx_events_slug ON events(slug);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_room ON events(id, status);

-- Content submissions
CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  queue_position BIGSERIAL,
  content_type content_type NOT NULL DEFAULT 'text',
  status content_status NOT NULL DEFAULT 'pending',
  text_content TEXT,
  media_urls JSONB DEFAULT '[]',
  thumbnail_url TEXT,
  contributor_name TEXT,
  contributor_email TEXT,
  contributor_ip TEXT,
  media_source media_source NOT NULL DEFAULT 'submission',
  external_id TEXT,
  metadata JSONB DEFAULT '{}',
  rejection_reason TEXT,
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMPTZ,
  rejected_by UUID REFERENCES profiles(id),
  rejected_at TIMESTAMPTZ,
  auto_approved BOOLEAN DEFAULT false,
  scheduled_start TIMESTAMPTZ,
  scheduled_end TIMESTAMPTZ,
  is_pinned BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  pin_expires_at TIMESTAMPTZ,
  feature_expires_at TIMESTAMPTZ,
  display_order INTEGER,
  view_count BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_submissions_event_id ON submissions(event_id);
CREATE INDEX idx_submissions_status ON submissions(event_id, status);
CREATE INDEX idx_submissions_queue ON submissions(event_id, queue_position);
CREATE INDEX idx_submissions_pending ON submissions(event_id, status, queue_position) WHERE status = 'pending';
CREATE INDEX idx_submissions_approved ON submissions(event_id, status, created_at) WHERE status = 'approved';
CREATE INDEX idx_submissions_created_at ON submissions(event_id, created_at);

-- Sequential approval queue tracking
CREATE TABLE approval_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  queue_position BIGINT NOT NULL,
  is_current BOOLEAN DEFAULT false,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, submission_id),
  UNIQUE(event_id, queue_position)
);

CREATE INDEX idx_approval_queue_event ON approval_queue(event_id, queue_position);

-- Analytics events
CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL,
  metric_value NUMERIC DEFAULT 1,
  metadata JSONB DEFAULT '{}',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_analytics_event_id ON analytics_events(event_id, recorded_at);
CREATE INDEX idx_analytics_client_id ON analytics_events(client_id, recorded_at);
CREATE INDEX idx_analytics_metric ON analytics_events(metric_type, recorded_at);

-- Hourly analytics aggregates
CREATE TABLE analytics_hourly (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  hour_bucket TIMESTAMPTZ NOT NULL,
  total_submissions INTEGER DEFAULT 0,
  approved_count INTEGER DEFAULT 0,
  rejected_count INTEGER DEFAULT 0,
  pending_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  active_users INTEGER DEFAULT 0,
  media_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, hour_bucket)
);

-- Audit logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_event ON audit_logs(event_id, created_at);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id, created_at);

-- Platform settings
CREATE TABLE platform_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Social provider configs (future integration)
CREATE TABLE social_providers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  provider media_source NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  config JSONB DEFAULT '{}',
  credentials_encrypted TEXT,
  last_sync_at TIMESTAMPTZ,
  sync_status TEXT DEFAULT 'idle',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, provider)
);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at);

-- Event archives
CREATE TABLE event_archives (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE UNIQUE,
  archive_slug TEXT NOT NULL UNIQUE,
  archive_url TEXT NOT NULL,
  total_content INTEGER DEFAULT 0,
  total_photos INTEGER DEFAULT 0,
  total_videos INTEGER DEFAULT 0,
  total_text INTEGER DEFAULT 0,
  statistics JSONB DEFAULT '{}',
  highlights JSONB DEFAULT '[]',
  snapshot_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Functions
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER events_updated_at BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER submissions_updated_at BEFORE UPDATE ON submissions FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-assign queue position on submission insert
CREATE OR REPLACE FUNCTION assign_queue_position()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO approval_queue (event_id, submission_id, queue_position)
  VALUES (NEW.event_id, NEW.id, NEW.queue_position);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER submission_queue_trigger
  AFTER INSERT ON submissions
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION assign_queue_position();

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE events;

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_hourly ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_archives ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Public can view active events by slug"
  ON events FOR SELECT
  USING (status IN ('active', 'archived'));

CREATE POLICY "Public can submit to active events"
  ON submissions FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM events e WHERE e.id = event_id AND e.status = 'active')
  );

CREATE POLICY "Public can view approved submissions"
  ON submissions FOR SELECT
  USING (status IN ('approved', 'pinned', 'featured'));

CREATE POLICY "Super admins full access profiles"
  ON profiles FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'));

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Super admins full access clients"
  ON clients FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'));

CREATE POLICY "Client admins access own client"
  ON clients FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.client_id = clients.id)
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin')
  );

CREATE POLICY "Event isolation - admins"
  ON events FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin')
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.client_id = events.client_id)
  );

CREATE POLICY "Event isolation - submissions admin"
  ON submissions FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin')
    OR EXISTS (
      SELECT 1 FROM profiles p
      JOIN events e ON e.client_id = p.client_id
      WHERE p.id = auth.uid() AND e.id = submissions.event_id
    )
  );

-- Seed platform settings
INSERT INTO platform_settings (key, value, description) VALUES
  ('platform_name', '"Shutter Studio Live Social Wall"', 'Platform display name'),
  ('primary_color', '"#4C1D95"', 'Platform primary brand color'),
  ('auto_approval_default', '10', 'Default auto-approval minutes'),
  ('max_file_size_mb', '50', 'Maximum upload file size in MB'),
  ('supported_media_types', '["text","image","video","gif","audio","document","mixed"]', 'Supported content types');

-- Storage bucket (run in Supabase dashboard or via API)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('submissions', 'submissions', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('branding', 'branding', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('frames', 'frames', true);
