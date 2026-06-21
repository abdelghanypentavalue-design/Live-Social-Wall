# Database Schema

## Entity Relationship

```
profiles ──────┐
               ├── clients ──── events ──── submissions
               │                  │              │
               │                  ├── approval_queue
               │                  ├── social_providers
               │                  ├── analytics_events
               │                  ├── analytics_hourly
               │                  └── event_archives
               │
               ├── notifications
               └── audit_logs

platform_settings (standalone)
```

## Core Tables

### profiles
Extends Supabase auth.users with role and client association.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID PK | References auth.users |
| email | TEXT | User email |
| role | user_role | super_admin, client_admin, event_admin, viewer |
| client_id | UUID FK | Associated client |

### clients
Organizations managed by Shutter Studio.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID PK | |
| name | TEXT | Client name |
| slug | TEXT UNIQUE | URL-friendly identifier |
| primary_color | TEXT | Brand color (#4C1D95 default) |
| theme | JSONB | Theme configuration |
| settings | JSONB | Client settings |

### events
Individual events (rooms).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID PK | Room identifier |
| client_id | UUID FK | Parent client |
| name | TEXT | Event name |
| slug | TEXT UNIQUE | URL slug (e.g., vodafone2026) |
| status | event_status | draft, active, paused, ended, archived |
| colors | JSONB | Event color palette |
| wall_settings | JSONB | Layout, orientation, animation |
| frame_url | TEXT | Frame overlay image |
| qr_code_url | TEXT | Generated QR code data URL |
| auto_approval_minutes | INTEGER | Auto-approve timeout |
| moderation_rules | JSONB | Blocked words, max length |

### submissions
User-submitted content.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID PK | |
| event_id | UUID FK | Room isolation key |
| queue_position | BIGSERIAL | Sequential ordering |
| content_type | content_type | text, image, video, etc. |
| status | content_status | pending, approved, rejected, pinned, featured |
| text_content | TEXT | Sanitized text |
| media_urls | JSONB | Array of storage URLs |
| is_pinned | BOOLEAN | Temporarily pinned |
| pin_expires_at | TIMESTAMPTZ | Pin expiry |
| auto_approved | BOOLEAN | Was auto-approved |

### approval_queue
Sequential processing tracker.

| Column | Type | Description |
|--------|------|-------------|
| event_id | UUID FK | |
| submission_id | UUID FK | |
| queue_position | BIGINT | FIFO order |
| processed_at | TIMESTAMPTZ | When processed |

### event_archives
Permanent event snapshots.

| Column | Type | Description |
|--------|------|-------------|
| event_id | UUID FK UNIQUE | |
| archive_slug | TEXT UNIQUE | URL slug |
| archive_url | TEXT | Full archive URL |
| statistics | JSONB | Event stats snapshot |
| highlights | JSONB | Top content |
| snapshot_data | JSONB | Full event + submissions data |

## Enums

```sql
user_role: super_admin | client_admin | event_admin | viewer
event_status: draft | active | paused | ended | archived
content_status: pending | approved | rejected | scheduled | pinned | featured
content_type: text | image | video | gif | audio | document | mixed
media_source: submission | instagram | facebook | tiktok | twitter | linkedin
```

## Storage Buckets

| Bucket | Public | Purpose |
|--------|--------|---------|
| submissions | Yes | User-uploaded media |
| branding | Yes | Client/event logos |
| frames | Yes | Event frame overlays |

## Triggers

- `update_updated_at` — Auto-update timestamps
- `assign_queue_position` — Auto-insert into approval_queue on submission

## Indexes

Optimized for:
- Event lookups by slug
- Submission filtering by event + status
- Queue ordering by position
- Analytics time-series queries
- Audit log searches
