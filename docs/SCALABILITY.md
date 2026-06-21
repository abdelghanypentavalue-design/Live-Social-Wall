# Scalability Strategy

## Target Capacity

| Metric | Target |
|--------|--------|
| Concurrent wall viewers | 10,000+ |
| Concurrent submissions | 1,000+ |
| Events per platform | Unlimited |
| Content per event | Unlimited |

## Frontend Optimizations

### Lazy Loading
- Images: `loading="lazy"` attribute
- Routes: React lazy loading (code splitting)
- Components: Dynamic imports for heavy charts

### Virtualization
- `@tanstack/react-virtual` for approval queue
- Masonry layout with `break-inside-avoid`
- Only render visible wall cards

### Bundle Optimization
```javascript
// vite.config.ts manual chunks
vendor: ['react', 'react-dom', 'react-router-dom']
motion: ['framer-motion']
charts: ['recharts']
```

### CDN-Ready Architecture
- Static assets served via Nginx with 1-year cache
- Supabase Storage URLs designed for CDN proxy
- API responses cacheable where appropriate

## Backend Optimizations

### Database Indexes
```sql
idx_submissions_event_id
idx_submissions_status (event_id, status)
idx_submissions_queue (event_id, queue_position)
idx_submissions_pending (partial index)
idx_analytics_event_id (event_id, recorded_at)
```

### Connection Pooling
- Supabase handles connection pooling (PgBouncer)
- Service role key for backend operations

### Background Jobs
- Auto-approval: 60-second interval
- Pin/feature expiry: 60-second interval
- Future: Bull/BullMQ with Redis for job queue

## Realtime Scaling

### Current (Single Node)
- In-memory WebSocket rooms
- Suitable for ~1,000 concurrent connections

### Horizontal Scaling
```
Load Balancer (sticky sessions)
    │
    ├── API Node 1 ── Redis Pub/Sub ── API Node 2
    │                                        │
    └── API Node 3 ──────────────────────────┘
```

Redis configuration included in Docker Compose.

## Media Optimization

### Image Processing
- `sharp` library for server-side compression
- Thumbnail generation on upload
- WebP conversion (future)

### Video Optimization
- Client-side: muted autoplay, loop
- Server-side: transcoding pipeline (future)
- Adaptive bitrate streaming (future)

## Caching Strategy

| Layer | Cache | TTL |
|-------|-------|-----|
| Wall content | Redis | 30s |
| Event config | Redis | 5min |
| Analytics | Redis | 1min |
| Static assets | Nginx/CDN | 1 year |

## Database Scaling

### Read Replicas
- Analytics queries → read replica
- Wall content → read replica
- Writes → primary

### Partitioning (Future)
```sql
-- Partition submissions by event_id for large events
CREATE TABLE submissions PARTITION BY HASH (event_id);
```

### Analytics Aggregation
- `analytics_hourly` pre-aggregated table
- Background job rolls up raw events

## Monitoring

Recommended stack:
- **Application:** Winston logs → Datadog/ELK
- **Infrastructure:** Prometheus + Grafana
- **Realtime:** WebSocket connection metrics
- **Database:** Supabase dashboard + pg_stat

## Deployment Scaling

```yaml
# docker-compose.yml scaling
services:
  backend:
    deploy:
      replicas: 3
  frontend:
    deploy:
      replicas: 2
```

## Cost Optimization

| Resource | Strategy |
|----------|----------|
| Storage | Lifecycle policies for archived events |
| Compute | Auto-scaling based on WebSocket connections |
| Database | Connection pooling, query optimization |
| CDN | Cache static assets, compress media |
