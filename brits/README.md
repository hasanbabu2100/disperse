# BRITS — Bangladesh Railway Integrated Ticketing System

A national-level, **ACID-compliant**, centralized railway ticketing system serving all passenger touchpoints through a single Central Server.

---

## Architecture Overview

```
                        ┌─────────────────────────────────┐
                        │       Central Server             │
                        │   Django REST API + PostgreSQL   │
                        │   (ACID Transactions)            │
                        └──────────────┬──────────────────┘
                                       │
        ┌──────────────────────────────┼───────────────────────────────┐
        │              │               │               │               │
        ▼              ▼               ▼               ▼               ▼
  ┌──────────┐  ┌──────────┐  ┌──────────────┐ ┌──────────┐  ┌──────────────┐
  │ Online   │  │  TTE     │  │  Vending     │ │  Agent   │  │  Central     │
  │ E-Ticket │  │  Panel   │  │  Machine     │ │  Portal  │  │  Admin Panel │
  │(Public)  │  │          │  │ (IP-locked)  │ │(IP-locked│  │              │
  └──────────┘  └──────────┘  └──────────────┘ └──────────┘  └──────┬───────┘
                                                                      │
                                                           ┌──────────┼──────────┐
                                                           │          │          │
                                                           ▼          ▼          ▼
                                                      ┌────────┐ ┌───────┐ ┌──────────┐
                                                      │ Admin  │ │Station│ │ Station  │
                                                      │ Panel  │ │ Admin │ │ Counter  │
                                                      │        │ │(IP-   │ │(IP-lock) │
                                                      └────────┘ │locked)│ └──────────┘
                                                                 └───────┘
```

## Portals (8 Total)

| # | Portal | URL Path | Access Control |
|---|--------|----------|----------------|
| 1 | **Online E-Ticket** | `/e-ticket` | Public + JWT for logged users |
| 2 | **TTE Panel** | `/tte` | JWT + Role Permission |
| 3 | **Vending Machine** | `/vending` | IP Whitelist (DB verified) |
| 4 | **Agent Portal** | `/agent` | IP Whitelist + JWT + Role |
| 5 | **Central Admin Panel** | `/central-admin` | Superuser/Central Admin role |
| 6 | **Admin Panel** | `/admin` | Central Admin Role Permission |
| 7 | **Station Admin Panel** | `/station-admin` | IP Whitelist + Central Admin Role |
| 8 | **Station Counter Panel** | `/station-counter` | IP Whitelist + Central Admin Role |

## Tech Stack

- **Backend**: Django 4.2 + Django REST Framework + PostgreSQL 15
- **Frontend**: React 18 + TypeScript + Tailwind CSS + Vite
- **Auth**: JWT (djangorestframework-simplejwt) with refresh token rotation
- **Cache**: Redis (seat holds, sessions)
- **Queue**: Celery + Redis (async tasks)
- **Proxy**: Nginx (rate limiting, IP forwarding)

## Key Features

### ACID-Compliant Ticket Booking
- PostgreSQL `SELECT FOR UPDATE NOWAIT` prevents double-seat-booking
- All seat assignment + payment recording in a single atomic transaction
- Temporary seat hold (10 min) during payment processing
- `ATOMIC_REQUESTS = True` wraps every HTTP request in a DB transaction

### IP-Based Access Control
- Vending machines, agents, station admins, and counters must connect from **whitelisted IPs**
- IPs managed via Central Admin Panel → stored in `brits_ip_whitelist` table
- `IPWhitelistMiddleware` enforces this on every request to restricted portals

### Role & Menu Permissions (RBAC)
- Central Admin defines **Roles** per portal (e.g., "TTE Officer", "Counter Staff")
- Each role has granular **menu permissions**: view, create, edit, delete, export
- Users are assigned roles by Central Admin — they can only see their permitted modules
- Sidebar navigation auto-hides menu items the user cannot view

### Booking Sources
| Source | Description |
|--------|-------------|
| `online` | E-Ticket self-service |
| `counter` | Station counter staff |
| `agent` | Authorized agents |
| `vending` | Automated kiosk |
| `tte` | On-board TTE issue |

## Quick Start

### Prerequisites
- Docker & Docker Compose
- (or) Python 3.11+, Node.js 20+, PostgreSQL 15, Redis 7

### Docker Compose (Recommended)

```bash
cd brits

# Copy and configure environment
cp backend/.env.example backend/.env
# Edit backend/.env with your settings

# Start all services
docker compose up -d

# Create superuser
docker compose exec backend python manage.py createsuperuser

# Access
# API:       http://localhost:8000/api/docs/
# Frontend:  http://localhost:3000/
# Admin:     http://localhost:8000/admin/
```

### Local Development

```bash
# Backend
cd brits/backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # configure DB, Redis
python manage.py migrate
python manage.py loaddata fixtures/initial_data.json
python manage.py createsuperuser
python manage.py runserver

# Frontend
cd brits/frontend
npm install
npm run dev   # http://localhost:3000
```

## Database Schema (Key Tables)

```
brits_users              → Custom user with portal assignment + role
brits_roles              → Role definitions per portal
brits_role_menu_permissions → Module-level CRUD permissions per role
brits_ip_whitelist       → IP-based access control
brits_agents             → Agent profiles + commission + balance
brits_vending_machines   → Vending machine registry

brits_stations           → Railway stations (code, name, coordinates)
brits_trains             → Train master data
brits_coaches            → Coach inventory per train
brits_seats              → Individual seat registry
brits_routes             → Route definitions
brits_route_stations     → Ordered stations on each route
brits_schedules          → Specific train runs by date
brits_fare_matrix        → Fare: train + from_station + to_station + class

brits_bookings           → Booking (PNR, passenger contact, totals)
brits_tickets            → Individual tickets (1 per passenger)
brits_seat_holds         → Temporary holds during payment (Redis-backed)
brits_cancellation_policy → Time-based refund rules

brits_payments           → Payment transactions
brits_refunds            → Refund records
brits_tte_verifications  → TTE check log
brits_audit_log          → Immutable audit trail (all mutations)
```

## API Endpoints

Base URL: `http://localhost:8000/api/v1/`
Full docs: `http://localhost:8000/api/docs/` (Swagger UI)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login/` | Login (all portals) |
| GET | `/auth/me/` | Current user profile + permissions |
| GET | `/portal/menu/` | Portal menu structure for user |
| GET | `/railway/search/` | Search available trains |
| POST | `/tickets/hold/` | Hold seats during checkout |
| POST | `/tickets/bookings/create_booking/` | ACID booking creation |
| GET | `/tickets/bookings/by_pnr/` | Retrieve booking by PNR |
| POST | `/tickets/bookings/{id}/cancel/` | Cancel with refund |
| POST | `/tickets/tte/verify/` | TTE ticket verification |
| GET | `/roles/ip-whitelist/verify/` | Verify IP for portal |

## Security

- All API mutations logged to `brits_audit_log` (user, IP, timestamp, action)
- JWT tokens have 8-hour access + 1-day refresh window
- Login rate limited to 10/hour per IP (Nginx)
- Booking rate limited to 10/minute per user
- IP whitelist enforced at middleware level for restricted portals
- Row-level locking prevents race conditions in seat booking
- PostgreSQL `SERIALIZABLE` isolation available for critical operations

## Cancellation Policy (Default)

| Hours Before Departure | Refund |
|-----------------------|--------|
| 48+ hours | 100% |
| 24-48 hours | 75% |
| 4-24 hours | 50% |
| < 4 hours | 0% |

---

*© Bangladesh Railway — BRITS v1.0*
