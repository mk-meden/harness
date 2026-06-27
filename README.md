# Harness

> **Enter the mode. Execute the mission. Build proof.**

Harness is an alter-ego productivity system. You activate a focused **identity mode**, run a deep-work **block** against one target, **park** distractions instead of obeying them, log **visible output** as proof, and review your progress across **Work**, **Athlete (football/body)**, and **Human (life)**.

This repo is a working MVP: a premium dark React Native app, a typed REST API, a PostgreSQL database, JWT auth, and a VPS-ready Docker setup.

```
Mobile App  →  Secure REST API  →  Backend (VPS)  →  PostgreSQL (VPS)
```

The phone never talks to the database directly — only through the API.

---

## Tech stack

| Layer        | Stack                                                                 |
| ------------ | --------------------------------------------------------------------- |
| **Mobile**   | React Native (Expo SDK 52), TypeScript, expo-router, React Query, Zustand, react-native-svg, expo-linear-gradient, SecureStore |
| **Backend**  | Node.js, Express, TypeScript (ESM), Prisma ORM, Zod, JWT, Argon2      |
| **Database** | PostgreSQL 16                                                         |
| **Deploy**   | Docker Compose (backend + Postgres), Nginx reverse-proxy notes        |

---

## Project structure

```
Harness/
├── docker-compose.yml         # backend + postgres
├── deploy/
│   └── nginx.conf.example     # reverse proxy template
├── backend/
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma       # 10 models + enums
│   │   └── seed.ts             # demo user + default content
│   └── src/
│       ├── index.ts            # server bootstrap
│       ├── app.ts              # express app
│       ├── config/env.ts
│       ├── lib/                # prisma, jwt, password, dates, score, xp, errors
│       ├── middleware/         # auth, validate (zod), error handler
│       ├── schemas/            # zod request schemas
│       ├── services/           # dashboard + provisioning logic
│       └── routes/             # auth, dashboard, modes, blocks, distractions,
│                               #   athlete, reviews, settings
└── mobile/
    ├── app/                    # expo-router screens
    │   ├── (auth)/             # login, register, onboarding
    │   ├── (tabs)/             # today, blocks, parked, athlete, review
    │   ├── activate.tsx        # start a block
    │   ├── block/[id].tsx      # live focus timer
    │   ├── complete/[id].tsx   # block completion + proof
    │   ├── park.tsx            # park a distraction (modal)
    │   ├── shutdown.tsx        # daily shutdown
    │   └── athlete-session.tsx # log an athlete session (modal)
    └── src/
        ├── theme/              # design tokens (oklch→hex), fonts
        ├── components/         # AppScreen, GlassCard, PrimaryButton, HarnessTimer…
        ├── api/                # client, endpoints, types, token storage, query client
        ├── hooks/              # React Query hooks + countdown
        ├── store/              # Zustand auth store
        └── lib/                # formatters
```

---

## Quick start (local, with Docker for DB)

The fastest path: run Postgres + API in Docker, run the Expo app on your machine.

### 1. Backend + database

```bash
cd backend
cp .env.example .env            # adjust JWT_SECRET for real use

# From the repo root, start Postgres + API:
cd ..
docker compose up -d --build

# Apply the schema (first run) and seed demo data:
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npx tsx prisma/seed.ts
```

API is now on `http://localhost:4000`. Health check: `GET http://localhost:4000/api/health`.

**Demo login:** `alex@harness.app` / `harness123`

### 2. Mobile app

```bash
cd mobile
npm install
cp .env.example .env            # set EXPO_PUBLIC_API_URL (see note below)
npx expo start
```

Open in **Expo Go** (scan the QR) or press `w` for web, `a`/`i` for emulators.

> **API URL per platform** (set in `mobile/.env`):
> - iOS simulator / web: `http://localhost:4000`
> - Android emulator: `http://10.0.2.2:4000`
> - Physical device: `http://<your-computer-LAN-ip>:4000` (same Wi-Fi)

---

## Running the backend without Docker

You need a local PostgreSQL instance.

```bash
cd backend
npm install
cp .env.example .env            # point DATABASE_URL at your Postgres
npm run prisma:generate
npm run prisma:migrate          # creates tables (dev migration)
npm run seed                    # optional demo data
npm run dev                     # tsx watch on http://localhost:4000
```

Production build:

```bash
npm run build && npm start
```

---

## Environment variables

**backend/.env**

| Var             | Example                                                        |
| --------------- | -------------------------------------------------------------- |
| `DATABASE_URL`  | `postgresql://harness:harness@localhost:5432/harness?schema=public` |
| `JWT_SECRET`    | long random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `JWT_EXPIRES_IN`| `30d`                                                          |
| `PORT`          | `4000`                                                         |
| `NODE_ENV`      | `development` / `production`                                   |
| `CORS_ORIGIN`   | `*` (dev) or `https://app.yourdomain.com`                      |

**mobile/.env**

| Var                   | Example                  |
| --------------------- | ------------------------ |
| `EXPO_PUBLIC_API_URL` | `http://localhost:4000`  |

---

## Database & migrations

The Prisma schema (`backend/prisma/schema.prisma`) defines:

`User`, `HarnessMode`, `HarnessBlock`, `ParkedDistraction`, `AthleteSession`, `AthleteMetric`, `DailyReview`, `WeeklyReview`, `UserSettings` + enums (`BlockStatus`, `CompletionResult`, `DistractionCategory`, `AthleteSessionType`).

```bash
npm run prisma:migrate     # create/apply a dev migration
npm run prisma:deploy      # apply migrations in prod (used by the Docker image on boot)
npm run prisma:studio      # browse data
npm run seed               # default modes + settings + demo content
```

On registration, every user is **auto-provisioned** with three default modes (Work Harness, Athlete Harness, Human Mode) and default settings (office Mon–Fri 12:00–20:00, weekday minimum 1 block, weekend 3, football 2/wk, strength 2/wk, running 1/wk).

---

## API overview

All routes are under `/api`. Protected routes require `Authorization: Bearer <token>`.

**Auth**
```
POST /api/auth/register      { name, email, password }      -> { token, user }
POST /api/auth/login         { email, password }            -> { token, user }
GET  /api/auth/me                                            -> { user }
```

**Dashboard**
```
GET  /api/dashboard/today    -> command center (minimum, completed, next mode,
                                 first target, social-mode lock, level/XP)
GET  /api/dashboard/week     -> weekly stats + Harness Score + Never-Miss-Twice
```

**Modes**
```
GET    /api/modes
POST   /api/modes
PATCH  /api/modes/:id
DELETE /api/modes/:id
```

**Blocks**
```
POST   /api/blocks/start         { modeId?, target, winCondition, nextAction?, durationMinutes }
POST   /api/blocks/:id/complete  { completionResult: YES|PARTIAL|NO, visibleOutput?, focusScore?, energyScore?, topDistraction? }
PATCH  /api/blocks/:id/cancel
GET    /api/blocks               ?limit&status
GET    /api/blocks/:id
```

**Distractions**
```
POST   /api/distractions             { category, thought, parkUntil?, returnAction?, blockId? }
GET    /api/distractions             ?resolved=true|false
PATCH  /api/distractions/:id/resolve
PATCH  /api/distractions/:id
```

**Athlete**
```
POST   /api/athlete/sessions             { sessionType, target?, durationMinutes?, notes?, metrics? }
GET    /api/athlete/sessions
GET    /api/athlete/stats                -> this week vs targets
POST   /api/athlete/sessions/:id/metrics { metricName, metricValue }
```

**Reviews**
```
POST   /api/reviews/daily        { mainOutput?, biggestDistraction?, tomorrowFirstTarget?, ... }
GET    /api/reviews/daily        ?limit
POST   /api/reviews/weekly       { bestOutput?, whatWorked?, whatToReduce?, nextWeekMainMission? }
GET    /api/reviews/weekly
```

**Settings**
```
GET    /api/settings
PATCH  /api/settings
```

### Business logic highlights

- **Daily minimum** is weekday vs weekend aware (from `UserSettings`).
- **Social Mode lock** — a psychological status: locked until the daily minimum is met, then "You earned Human Mode." (not an actual blocker).
- **Never Miss Twice** — detects whether the daily minimum was missed two days in a row over a trailing window.
- **Harness Score (0–100)** — simple weighted buckets: blocks (35) · athlete (25) · reviews (15) · distraction control (15) · never-miss-twice bonus (10).
- **XP / Levels** — derived from activity (completed blocks, win conditions, parked distractions, athlete sessions, reviews) — the reward layer shown in the UI.

---

## VPS deployment — run 24/7 on Ubuntu

The backend is designed to run continuously under Docker. Both services use
`restart: unless-stopped`, so once Docker starts on boot they recover from
crashes **and** reboots automatically.

### 1. One-time server setup (Ubuntu)

```bash
# Install Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER          # log out/in so `docker` works without sudo

# Make Docker (and therefore the containers) start on every boot
sudo systemctl enable --now docker
```

### 2. Deploy

```bash
git clone <your-repo> harness && cd harness

cp .env.example .env                   # then edit .env:
#   JWT_SECRET=$(openssl rand -hex 48)
#   POSTGRES_PASSWORD=<strong password>
#   CORS_ORIGIN=https://app.yourdomain.com   (or * while testing)

docker compose up -d --build
```

On boot the API container runs `prisma migrate deploy`, which applies the
baseline migration (`backend/prisma/migrations/0_init`) and creates every table.
Optional demo data:

```bash
docker compose exec backend npx tsx prisma/seed.ts
```

Verify it's alive:

```bash
curl http://localhost:4000/api/health      # {"status":"ok",...}
docker compose ps                          # both services "Up"
```

### 3. Day-2 operations

```bash
docker compose logs -f backend            # follow logs
docker compose restart backend            # restart API
docker compose down                       # stop everything (data persists in the volume)
git pull && docker compose up -d --build  # deploy a new version (migrations re-run automatically)

# Backup / restore the database
docker compose exec db pg_dump -U harness harness > backup-$(date +%F).sql
cat backup.sql | docker compose exec -T db psql -U harness -d harness
```

### 4. Firewall + reverse proxy + TLS (recommended)

```bash
# Firewall: allow SSH + web only. Postgres is NOT published, so nothing to open for it.
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

Put Nginx in front so you get a domain + free HTTPS. Set `API_BIND=127.0.0.1`
in `.env` first (so the API is only reachable through Nginx), then:

```bash
sudo apt install -y nginx
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/harness
# edit server_name -> api.yourdomain.com
sudo ln -s /etc/nginx/sites-available/harness /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com    # free, auto-renewing TLS
```

Then point the mobile app at `https://api.yourdomain.com` via `EXPO_PUBLIC_API_URL`.

> If you just want to test against the raw IP without Nginx, keep `API_BIND=0.0.0.0`,
> run `sudo ufw allow 4000`, and hit `http://<vps-ip>:4000`.

**Production hardening checklist:**
- [ ] Strong `JWT_SECRET` and `POSTGRES_PASSWORD` in `.env` (never committed).
- [ ] `CORS_ORIGIN` restricted to your app origin.
- [ ] Postgres not published to the host (default — the `db` `ports:` mapping stays commented).
- [ ] `API_BIND=127.0.0.1` + Nginx + TLS in front of the API.
- [ ] UFW enabled; only SSH + 80/443 open.
- [ ] `systemctl enable docker` so containers return after a reboot.
- [ ] Regular `pg_dump` backups of the database volume.

---

## Design

The UI is built directly from the Claude Design handover (`Harness.dc.html`): matte-black/charcoal gradients, glassmorphism cards, **electric-blue** (focus/work) and **neon-green** (proof/athlete) accents, Space Grotesk + Geist + Geist Mono type, and a 5-tab mission-control layout. oklch colors from the design were converted to hex for React Native in `mobile/src/theme/colors.ts`.

---

## Scripts cheat-sheet

**backend**
```
npm run dev               # watch-mode dev server
npm run build / start     # compile / run
npm run prisma:migrate    # dev migration
npm run prisma:deploy      # prod migrate
npm run seed              # demo data
npm run typecheck         # tsc --noEmit
```

**mobile**
```
npm run start             # expo start
npm run android / ios / web
npm run typecheck
```
