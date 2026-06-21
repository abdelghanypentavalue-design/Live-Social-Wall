# API Specification

Base URL: `http://localhost:3001/api`

All authenticated endpoints require: `Authorization: Bearer <token>`

## Health

### GET /health

```json
{ "success": true, "status": "healthy", "timestamp": "2026-06-21T..." }
```

---

## Clients

### GET /clients
List clients. Super admin sees all; client admin sees own.

### GET /clients/:id
Get client by ID.

### POST /clients
Create client. **Super admin only.**

```json
{
  "name": "Vodafone",
  "slug": "vodafone",
  "contact_email": "events@vodafone.com",
  "primary_color": "#E60000"
}
```

### PUT /clients/:id
Update client.

### DELETE /clients/:id
Delete client. **Super admin only.**

---

## Events

### GET /events
List events. Filter by `?clientId=uuid`.

### GET /events/public/:slug
Public event data for walls and submission pages.

### GET /events/:id
Get event by ID.

### POST /events
Create event. Auto-generates URLs and QR code.

```json
{
  "client_id": "uuid",
  "name": "Vodafone Summit 2026",
  "slug": "vodafone2026",
  "hashtag": "VodafoneSummit",
  "status": "draft",
  "start_date": "2026-03-15T09:00:00Z",
  "end_date": "2026-03-17T18:00:00Z",
  "auto_approval_minutes": 10,
  "colors": {
    "primary": "#E60000",
    "secondary": "#4C1D95",
    "background": "#0F0A1A"
  }
}
```

### PUT /events/:id
Update event.

### PATCH /events/:id/status
```json
{ "status": "active" }
```

### POST /events/:id/regenerate-qr
Regenerate QR code.

### DELETE /events/:id
Delete event. **Super admin only.**

---

## Submissions

### POST /submissions/:eventSlug
Public submission endpoint. Rate limited.

**Content-Type:** `multipart/form-data`

| Field | Type | Required |
|-------|------|----------|
| textContent | string | No |
| contributorName | string | No |
| contributorEmail | string | No |
| media | file[] | No |

**Response:**
```json
{
  "success": true,
  "data": { "id": "uuid", "status": "pending", ... },
  "message": "Your content has been submitted successfully and is waiting for approval."
}
```

### GET /submissions/:eventSlug/wall
Get approved content for live wall. Increments view count.

### GET /submissions/:eventId/queue
Get sequential approval queue. **Auth required.**

### POST /submissions/:eventId/approve/:submissionId
Approve current queue item. Must process in order.

### POST /submissions/:eventId/reject/:submissionId
Reject current queue item.

```json
{ "reason": "Inappropriate content" }
```

### POST /submissions/:eventId/pin/:submissionId
Pin content temporarily.

```json
{ "durationMinutes": 60 }
```

### POST /submissions/:eventId/feature/:submissionId
Feature sponsor content.

```json
{ "durationMinutes": 30 }
```

---

## Analytics

### GET /analytics/platform
Platform-wide metrics. **Super admin only.**

### GET /analytics/event/:eventId
Per-event analytics.

---

## Archive

### POST /archive/:eventId
Archive an event. **Auth required.**

### GET /archive/:slug
Public archive access.

---

## Platform

### GET /platform/notifications
User notifications.

### PATCH /platform/notifications/:id/read
Mark notification as read.

### GET /platform/social-providers
List available social providers.

### GET /platform/realtime/stats
WebSocket connection stats.

### GET /platform/settings
Platform settings.

---

## WebSocket

**Endpoint:** `ws://localhost:3001/ws?eventId=<uuid>`

### Messages

**Connected:**
```json
{ "type": "connected", "eventId": "uuid", "clientId": "uuid" }
```

**New Content:**
```json
{ "type": "new_content", "payload": { ...submission } }
```

**Content Update:**
```json
{ "type": "content_update", "payload": { ...submission } }
```

**Ping/Pong:**
```json
{ "type": "ping" } → { "type": "pong" }
```

## Error Responses

```json
{
  "success": false,
  "error": "Error message"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
