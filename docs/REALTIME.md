# Realtime Architecture

## Overview

The platform uses a dual-realtime strategy combining Supabase Realtime (PostgreSQL changes) and custom WebSockets (low-latency wall updates).

## Channels

### 1. Supabase Realtime (PostgreSQL)

Tables published to realtime:

| Table | Events | Use Case |
|-------|--------|----------|
| `submissions` | INSERT, UPDATE | Wall content changes |
| `notifications` | INSERT | Admin notifications |
| `events` | UPDATE | Event status changes |

**Client subscription:**
```typescript
supabase
  .channel(`submissions:${eventId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'submissions',
    filter: `event_id=eq.${eventId}`
  }, callback)
  .subscribe();
```

### 2. WebSocket Hub (Custom)

Room-based WebSocket server for instant wall updates.

**Connection:**
```
ws://host/ws?eventId=<uuid>&clientId=<optional>
```

**Room isolation:**
- Each `eventId` maps to a separate room
- Messages broadcast only within the room
- No cross-event leakage

**Message flow:**
```
Submission Approved
       │
       ▼
RealtimeService.notifyNewContent(eventId, submission)
       │
       ▼
Broadcast to all clients in room
       │
       ▼
Live Wall receives → AnimatePresence adds card
```

## Live Wall Update Strategy

1. **Initial load** — REST API fetch approved submissions
2. **WebSocket** — Instant notification of new/updated content
3. **Supabase Realtime** — Fallback for missed WebSocket events
4. **Reconnection** — Auto-reconnect with exponential backoff

## Performance Optimizations

| Technique | Implementation |
|-----------|---------------|
| Room isolation | Map<eventId, Set<clients>> |
| Heartbeat | 30s ping/pong |
| Lazy loading | `loading="lazy"` on images |
| Virtualization | `@tanstack/react-virtual` for large lists |
| Debounced updates | Batch rapid submissions |

## Scaling WebSockets

For 10,000+ concurrent viewers:

1. **Redis Pub/Sub** — Share room state across server instances
2. **Sticky sessions** — Load balancer affinity
3. **Edge WebSockets** — Cloudflare Workers or similar
4. **Read replicas** — Separate read/write paths

```
┌─────────┐    ┌─────────┐    ┌─────────┐
│ WS Node │    │ WS Node │    │ WS Node │
│    1    │    │    2    │    │    3    │
└────┬────┘    └────┬────┘    └────┬────┘
     │              │              │
     └──────────────┼──────────────┘
                    ▼
              ┌──────────┐
              │  Redis   │
              │ Pub/Sub  │
              └──────────┘
```

## Notification Realtime

Admin notifications use Supabase Realtime:

```typescript
supabase
  .channel(`notifications:${userId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'notifications',
    filter: `user_id=eq.${userId}`
  }, callback)
  .subscribe();
```

Notification types:
- `new_submission` — Content submitted
- `content_approved` — Content went live
- `content_rejected` — Content rejected
