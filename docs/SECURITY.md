# Security Architecture

## Authentication

- **Supabase Auth** — JWT-based authentication
- **Bearer tokens** — All API requests authenticated via `Authorization` header
- **Session persistence** — Zustand with localStorage (frontend)

## Authorization (RBAC)

| Role | Scope |
|------|-------|
| `super_admin` | Platform-wide |
| `client_admin` | Client-scoped via `client_id` |
| `event_admin` | Event-scoped |
| `viewer` | Read-only |

Enforced at:
1. Express middleware (`requireRole`)
2. Supabase RLS policies
3. Service layer validation

## Row-Level Security

PostgreSQL RLS ensures database-level isolation:

```sql
-- Events: admins see only their client's events
CREATE POLICY "Event isolation - admins"
  ON events FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin')
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.client_id = events.client_id)
  );
```

## Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| Global API | 100 requests | 15 minutes |
| Submissions | 20 requests | 15 minutes per IP |

Implementation: `express-rate-limit`

## Input Validation

| Layer | Tool | Purpose |
|-------|------|---------|
| Text sanitization | `sanitize-html` | XSS prevention |
| File validation | Custom middleware | MIME type, size, extension |
| Schema validation | `zod` | Request body validation |
| Moderation rules | Rule-based engine | Blocked words, length limits |

## File Upload Security

```typescript
// Blocked extensions
['.exe', '.bat', '.cmd', '.sh', '.ps1', '.dll', '.scr', '.vbs', '.js', '.html']

// Allowed MIME types per content type
image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
video: ['video/mp4', 'video/webm', 'video/quicktime']
// ...

// Max file size: 50MB (configurable)
```

## HTTP Security Headers

Via `helmet`:
- Content Security Policy
- X-Frame-Options
- X-Content-Type-Options
- Strict-Transport-Security (production)

## Audit Logging

All admin actions logged to `audit_logs`:

| Field | Description |
|-------|-------------|
| user_id | Acting user |
| action | e.g., `submission.approve` |
| entity_type | e.g., `submission` |
| entity_id | Target resource |
| event_id | Event context |
| old_values / new_values | Change diff |
| ip_address | Client IP |
| user_agent | Browser info |

## Event Isolation

Content from one event **never** appears in another:

1. All queries filter by `event_id`
2. WebSocket rooms keyed by `eventId`
3. RLS policies enforce at DB level
4. Analytics aggregated per event

## Secrets Management

| Secret | Storage |
|--------|---------|
| Supabase keys | Environment variables |
| JWT secret | Environment variables |
| Social credentials | Encrypted in `social_providers.credentials_encrypted` |

**Never commit:** `.env`, service role keys, JWT secrets

## CORS

Configured per environment:
```
CORS_ORIGIN=http://localhost:5173  # Development
CORS_ORIGIN=https://app.shutterstudio.com  # Production
```

## Future: AI Moderation

Interface ready for integration:

```typescript
interface ModerationProvider {
  name: string;
  moderate(content: { text?: string; mediaUrls?: string[] }): Promise<ModerationResult>;
}
```

Current: `RuleBasedModerationProvider`
Future: AWS Rekognition, Google Cloud Vision, OpenAI Moderation
