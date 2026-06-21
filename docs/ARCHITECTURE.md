# System Architecture

## Overview

Shutter Studio Live Social Wall is a multi-tenant SaaS platform built on a room-based architecture where each event operates as an isolated room with its own content, realtime channels, analytics, and settings.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │ Homepage │  │ Dashboard│  │ Live Wall│  │ Submit Page  │   │
│  │ (React)  │  │ (React)  │  │ (React)  │  │ (React)      │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────┬───────┘   │
└───────┼──────────────┼──────────────┼────────────────┼──────────┘
        │              │              │                │
        ▼              ▼              ▼                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     API Gateway (Express)                        │
│  ┌─────────┐ ┌──────────┐ ┌────────────┐ ┌─────────────────┐ │
│  │ Auth    │ │ Rate     │ │ Validation │ │ RBAC            │ │
│  │ Middleware│ │ Limiting │ │ & Sanitize │ │ Middleware      │ │
│  └─────────┘ └──────────┘ └────────────┘ └─────────────────┘ │
└───────────────────────────┬─────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌──────────────┐  ┌─────────────────┐  ┌──────────────┐
│   Services   │  │  WebSocket Hub  │  │  Background  │
│              │  │  (Room-based)   │  │  Jobs        │
│ • Clients    │  │                 │  │              │
│ • Events     │  │ eventId rooms   │  │ • Auto-approve│
│ • Submissions│  │ broadcast       │  │ • Pin expiry  │
│ • Analytics  │  │                 │  │ • Archive     │
│ • Archives   │  └─────────────────┘  └──────────────┘
│ • Notifications│
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Supabase                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │PostgreSQL│  │ Realtime │  │ Storage  │  │ Auth         │  │
│  │ + RLS    │  │ Channels │  │ Buckets  │  │ (JWT)        │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Room-Based Isolation

Each event is a **room** with complete isolation:

| Isolation Domain | Mechanism |
|-----------------|-----------|
| Content | `event_id` foreign key on all submissions |
| Realtime | WebSocket rooms keyed by `eventId` |
| Analytics | Aggregated per `event_id` |
| Settings | Event-level JSONB configuration |
| Approval Queue | Sequential queue per event |
| RLS Policies | PostgreSQL row-level security |

## Service Layer

### Core Services

| Service | Responsibility |
|---------|---------------|
| `ClientService` | CRUD for client organizations |
| `EventService` | Event lifecycle, QR generation, URLs |
| `SubmissionService` | Content submission, approval queue, auto-approval |
| `AnalyticsService` | Event and platform metrics |
| `ArchiveService` | Event archival with permanent snapshots |
| `NotificationService` | Admin realtime notifications |
| `RealtimeService` | WebSocket room management |

### Provider Architecture

Social media integrations use a pluggable provider pattern:

```
SocialProviderRegistry
  ├── InstagramProvider (stub)
  ├── FacebookProvider (stub)
  ├── TikTokProvider (stub)
  ├── TwitterProvider (stub)
  └── LinkedInProvider (stub)
```

Each provider implements:
- `fetchPosts()` — Pull content from platform
- `normalizePost()` — Convert to internal format
- `validateConfig()` — Validate credentials
- `isConfigured()` — Check event-level config

## Content Approval Flow

```
Submission → Pending → Approval Queue (FIFO)
                          │
                    ┌─────┴─────┐
                    ▼           ▼
                Approve      Reject
                    │           │
                    ▼           ▼
              Live Wall    Discarded
                    │
              Auto-approve (after N minutes)
              if moderation passes
```

## Role-Based Access Control

| Role | Permissions |
|------|------------|
| `super_admin` | Full platform access |
| `client_admin` | Own client's events and content |
| `event_admin` | Specific event management |
| `viewer` | Read-only dashboard access |

## Deployment Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Nginx     │────▶│  Frontend   │     │   Redis     │
│  (Port 80)  │     │  (Static)   │     │  (Cache)    │
└──────┬──────┘     └─────────────┘     └──────┬──────┘
       │                                        │
       ▼                                        ▼
┌─────────────┐                          ┌─────────────┐
│   Backend   │◀────────────────────────▶│   Supabase  │
│  (Port 3001)│                          │  (Cloud)    │
└─────────────┘                          └─────────────┘
```

## Future Integration Points

1. **AI Moderation** — `ModerationProvider` interface ready in `validation.ts`
2. **Social Media** — Provider registry with stub implementations
3. **CDN** — Storage URLs designed for CDN proxy
4. **Redis** — Cache layer configured in Docker Compose
