# Shutter Studio Live Social Wall

Enterprise-grade SaaS platform for live social walls, event engagement, digital signage, content collection, and event archives.

## Platform Overview

**Shutter Studio Live Social Wall** combines:

- Live Social Wall (Instagram-style dynamic walls)
- Event Engagement Platform
- Digital Signage Platform
- Content Collection Platform
- Event Archive Platform

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, TailwindCSS, Framer Motion |
| Backend | Node.js, Express, TypeScript |
| Database | Supabase (PostgreSQL) |
| Realtime | Supabase Realtime + WebSockets |
| Storage | Supabase Storage |
| Deployment | Docker, Docker Compose, Nginx |

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (for production)
- Supabase project

### Setup

1. **Clone and install dependencies**

```bash
npm install
```

2. **Environment is pre-configured for local dev**

The project includes a `.env` with `USE_LOCAL_DEV=true`. No Supabase account is required to run locally.

3. **Start development servers**

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- WebSocket: ws://localhost:3001/ws

4. **Sign in** at http://localhost:5173/login

| Email | Password |
|-------|----------|
| `admin@shutterstudio.com` | `ShutterStudio2026!` |

### Using Real Supabase (Production)

1. Create a Supabase project and update `.env` with your keys
2. Set `USE_LOCAL_DEV=false`
3. Run `supabase/migrations/001_initial_schema.sql` in Supabase SQL Editor
4. Run `npm run seed:admin` to create the admin user

### Docker Production

```bash
docker compose up -d --build
```

## Project Structure

```
├── frontend/                 # React SPA
│   ├── src/
│   │   ├── components/       # UI components & layout
│   │   ├── pages/            # Route pages
│   │   ├── hooks/            # Custom React hooks
│   │   ├── lib/              # API & Supabase clients
│   │   ├── stores/           # Zustand state management
│   │   └── types/            # TypeScript types
│   └── Dockerfile
├── backend/                  # Express API
│   ├── src/
│   │   ├── config/           # Environment configuration
│   │   ├── middleware/       # Auth, security, rate limiting
│   │   ├── routes/           # API route handlers
│   │   ├── services/         # Business logic
│   │   ├── providers/        # Social media provider architecture
│   │   └── types/            # TypeScript types
│   └── Dockerfile
├── supabase/
│   └── migrations/           # Database schema
├── docs/                     # Architecture documentation
└── docker-compose.yml
```

## Platform Hierarchy

```
Super Admin (Shutter Studio)
  └── Clients
        └── Events (Rooms)
              └── Live Walls
                    └── Submissions
```

## Key URLs

| Route | Description |
|-------|-------------|
| `/` | Marketing homepage |
| `/login` | Admin authentication |
| `/dashboard` | Super Admin / Client dashboard |
| `/event/:slug` | Live social wall |
| `/event/:slug?kiosk=true` | Kiosk/fullscreen mode |
| `/submit/:slug` | Public content submission |
| `/archive/:slug` | Permanent event archive |

## Features

- **Room-based isolation** — Events operate as independent rooms
- **Sequential approval queue** — Admins process submissions in order
- **Auto-approval** — Configurable timeout with moderation rules
- **Realtime updates** — WebSocket + Supabase Realtime
- **QR codes** — Auto-generated per event
- **Event archives** — Permanent links with full content snapshot
- **Analytics** — Per-event and platform-wide metrics
- **Content scheduler** — Pin and feature content with expiry
- **Social provider architecture** — Ready for Instagram, Facebook, TikTok, X, LinkedIn

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API Specification](docs/API.md)
- [Realtime Architecture](docs/REALTIME.md)
- [Security](docs/SECURITY.md)
- [Scalability](docs/SCALABILITY.md)
- [Database Schema](docs/DATABASE.md)

## License

Proprietary — Shutter Studio. All rights reserved.
