# 💰 SmartFinance — Personal Finance Intelligence Platform

> A full-stack FinTech web application that helps Indian users track wealth, plan investments, manage loans, set financial goals, and learn through curated content — all in one place.

---

## 📸 Preview

| Page | Description |
|------|-------------|
| `/` | Landing page with services, testimonials, SIP/lumpsum calculators |
| `/dashboard` | Personalized financial overview — assets, loans, goals, SIP |
| `/onboarding` | Multi-step profile wizard collecting income, risk, goals |
| `/planner` | AI-assisted financial planning with budget breakdown |
| `/insurance` | Insurance coverage checker and gap analyzer |
| `/webinars` | Live & upcoming financial webinar listings |
| `/admin/portal` | Admin dashboard — user analytics, content management |

---

## 🗂️ Project Structure

```
Fintech/
├── src/                          # Frontend (React + TypeScript)
│   └── app/
│       ├── pages/                # All page components
│       │   ├── Home.tsx
│       │   ├── Dashboard.tsx
│       │   ├── Onboarding.tsx
│       │   ├── FinancialPlanner.tsx
│       │   ├── Insurance.tsx
│       │   ├── SIPCalculator.tsx
│       │   ├── LumpsumCalculator.tsx
│       │   ├── Webinars.tsx
│       │   ├── Services.tsx
│       │   ├── Settings.tsx
│       │   ├── Login.tsx
│       │   ├── Signup.tsx
│       │   ├── AdminLogin.tsx
│       │   └── AdminPortal.tsx
│       ├── auth/
│       │   ├── AuthContext.tsx   # Auth state provider (user + admin)
│       │   ├── authService.ts    # Login, register, OTP, admin auth
│       │   └── ProtectedRoute.tsx
│       ├── components/
│       │   ├── Navbar.tsx
│       │   ├── Footer.tsx
│       │   └── ui/               # Radix UI + shadcn component library
│       ├── data/
│       │   └── mockData.ts       # Financial profiles, content, seeded data
│       ├── routes.tsx            # React Router v7 route definitions
│       └── App.tsx
│
├── backend/                      # Backend (Node.js + Express)
│   ├── server.js                 # App entry point
│   ├── config/
│   │   ├── db.js                 # PostgreSQL pool (pg)
│   │   └── passport.js           # Google OAuth strategy
│   ├── controllers/
│   │   ├── authController.js     # Signup, login, OTP, Google OAuth
│   │   ├── userController.js     # Onboarding, profile, password
│   │   └── adminController.js    # Admin analytics, user management
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── adminRoutes.js
│   │   └── contentRoutes.js
│   ├── middleware/
│   │   ├── auth.js               # JWT verify + requireProfileComplete
│   │   ├── validate.js           # express-validator error handler
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Admin.js
│   │   └── Content.js
│   ├── utils/
│   │   ├── jwt.js                # Sign, verify, revoke tokens
│   │   ├── otp.js                # Generate + verify 6-digit OTPs
│   │   ├── email.js              # Nodemailer (OTP + welcome emails)
│   │   └── response.js           # ok() / fail() helpers
│   └── db/
│       ├── migrate.js            # Create all tables (idempotent)
│       └── seed.js               # Demo data
│
├── index.html
├── vite.config.ts
└── package.json
```

---

## ⚙️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3 | UI framework |
| TypeScript | — | Type safety |
| Vite | 6.3 | Build tool & dev server |
| React Router | 7.13 | Client-side routing |
| Tailwind CSS | 4.1 | Utility-first styling |
| Motion (Framer) | 12.x | Animations |
| Recharts | 2.15 | Charts & data visualization |
| Radix UI | various | Accessible headless components |
| shadcn/ui | — | Pre-built component system |
| Lucide React | 0.487 | Icon library |
| React Hook Form | 7.55 | Form state management |
| Sonner | 2.x | Toast notifications |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 18+ | Runtime |
| Express | 4.18 | HTTP server & routing |
| PostgreSQL | 14+ | Primary database |
| pg / pg-pool | 8.x | Database client & pooling |
| bcryptjs | 2.4 | Password hashing |
| jsonwebtoken | 9.x | JWT auth tokens |
| Passport.js | 0.7 | Google OAuth 2.0 |
| Nodemailer | 6.9 | OTP & transactional emails |
| Helmet | 7.x | HTTP security headers |
| express-rate-limit | 7.x | API rate limiting |
| express-validator | 7.x | Input validation |
| dotenv | 16.x | Environment config |

---

## Deploy to Railway

Use the existing [SmartFinance Railway project](https://railway.com/project/bcdef345-a275-4486-a875-3409fccaeb1f) and its [public HTTPS domain](https://smartfinance-production-7a5f2744.up.railway.app). Both application services deploy from `main` in `gau-rav-001/Fintech-App`. Each service detects the Dockerfile in its root directory.

| Railway service | Root or image | Network and storage | Deploy health check |
|---|---|---|---|
| `SmartFinance` | `/` and `Dockerfile` | Existing public domain, target port `8080`. Nginx serves the React SPA and proxies `/api` on the same origin. | `/api/ready` |
| `backend` | `/backend` and `backend/Dockerfile` | Private port `5000`. Express listens on IPv4 and IPv6. | `/ready` |
| `Postgres` | Railway PostgreSQL template | Private port `5432`, volume at `/var/lib/postgresql/data`. | Managed by the template |
| `Redis` | Railway Redis template | Private port `6379`, password authentication, volume at `/data` for OTP storage and JWT revocations. | Managed by the template |

### Configure services and variables

1. Open the production environment. Reuse the `SmartFinance` service that owns the domain. Add `backend`, `Postgres` and `Redis` only if they are missing. Keep the backend and data services on the private network. If a data template creates a public TCP proxy, remove it from the new template service before connecting the app. Review any existing database backups before changing its storage configuration.
2. Connect `backend` to the same repository and branch as `SmartFinance`. Use the roots and health checks in the table with a 300-second health check timeout. Keep the Dockerfile start commands. Set the existing frontend domain's target port to `8080` in Networking.
3. Set these variables on the `SmartFinance` frontend service. Both browser API clients default to same-origin `/api`. Leave `VITE_API_URL` unset for this deployment.

   ```dotenv
   PORT=8080
   BACKEND_HOST=${{backend.RAILWAY_PRIVATE_DOMAIN}}
   BACKEND_PORT=${{backend.PORT}}
   TRUST_RAILWAY_EDGE=true
   ```

   `TRUST_RAILWAY_EDGE` enables forwarding of the client address supplied by Railway's public ingress. Docker Compose uses its explicit `backend` service hostname and leaves Railway ingress header handling off.

4. Set these variables on `backend`.

   ```dotenv
   NODE_ENV=production
   PORT=5000
   CLIENT_URL=https://smartfinance-production-7a5f2744.up.railway.app
   COOKIE_SECURE=true
   COOKIE_SAME_SITE=lax
   TRUST_PRIVATE_FRONTEND=true
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   REDIS_URL=${{Redis.REDIS_URL}}
   EMAIL_MODE=real
   ```

   Omit `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD` when using `DATABASE_URL`. `TRUST_PRIVATE_FRONTEND` assumes `backend` has no public ingress. For a database outside Railway's private network, configure certificate-validated TLS with `DB_SSL=true` and the appropriate trust chain.

5. Add `JWT_SECRET`, `RESEND_API_KEY` and `EMAIL_FROM` directly in the Railway backend's Variables tab. Generate a cryptographically random JWT secret of at least 32 bytes for a new service and preserve it across deployments. Set `EMAIL_FROM` to an address on your verified Resend sending domain and use an API key authorized to send from it. The app uses the Resend HTTPS API. For Railway plans with outbound SMTP, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_USER`, `EMAIL_PASS` and `EMAIL_FROM` can be used in place of Resend. Keep credentials in Railway rather than in GitHub, Docker build arguments or any `VITE_*` variables. [Railway email delivery](https://docs.railway.com/networking/outbound-networking#email-delivery)
6. For Google sign-in, configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_CALLBACK_URL` on the backend and register `https://smartfinance-production-7a5f2744.up.railway.app/api/auth/google/callback` as the authorized redirect URI in Google Cloud. For admin access, set `ADMIN_ALLOWED_EMAILS` and provision an approved administrator with `npm run db:seed` using the private `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and `SEED_ADMIN_NAME` inputs. Remove the bootstrap password afterward. For hosted AI features, set `AI_PROVIDER` and the corresponding provider key in Railway. See [backend environment example](backend/.env.example) and [AI configuration](backend/ai/README.md).

### Deploy and verify

1. Deploy the data services before the backend. The backend Docker command applies the versioned PostgreSQL migrations transactionally before opening its listener. A PostgreSQL advisory lock prevents concurrent migration runs. Keep the PostgreSQL and Redis volumes attached across deploys and use Railway volume backups before changes that affect existing data.
2. Deploy the `backend` and `SmartFinance` services from the same `main` commit. In Railway's backend deployment logs, check for successful API startup. In the frontend logs, check that Nginx rendered its template and started. Nginx reads the container's DNS resolvers and resolves the backend at request time.
3. Verify from outside Railway. The readiness probe checks the PostgreSQL schema and Redis connectivity.

   ```bash
   BASE=https://smartfinance-production-7a5f2744.up.railway.app
   curl -fsS "$BASE/"                 # HTML, HTTP 200
   curl -fsS "$BASE/login"            # SPA deep link, HTTP 200
   curl -fsS "$BASE/api/health"       # {"status":"ok"}
   curl -fsS "$BASE/api/ready"        # {"status":"ready"}
   curl -si "$BASE/api/auth/me"       # HTTP 401 without a session
   ```

   Use a controlled mailbox to confirm signup or login delivers a real OTP and that verification sets a Secure, HttpOnly session cookie. If readiness fails, inspect the deployment via the Railway dashboard or run `railway logs --service backend` and `railway logs --service SmartFinance` from a linked CLI session.

### Railway Infrastructure as Code

[`.railway/railway.ts`](.railway/railway.ts) records the service configuration for the existing environment. Service secrets remain in Railway. Railway-generated domain assignments and their target ports are configured in Networking. To review configuration drift with an authenticated Railway CLI, run `npm ci --prefix .railway`, link to the existing production environment, and run `railway config plan`. Review the plan for any service, volume, or variable removal before applying it. [Railway Infrastructure as Code](https://docs.railway.com/infrastructure-as-code)

### Local Docker Compose

Copy `.env.example` to `.env` and supply your local database and Redis passwords, a random JWT secret, the HTTPS `CLIENT_URL` used to reach the app, and working mail credentials. `docker compose up --build -d` starts all four services. The frontend binds to `127.0.0.1:3000` by default. For production-mode cookies and callback URLs, use a local TLS proxy at the configured `CLIENT_URL`. For HTTP-only development use Vite and the backend development server below. Compose stores PostgreSQL and Redis data in the `pgdata` and `redisdata` named volumes.

## 🚀 Getting Started

### Prerequisites

- Node.js 22 or higher to match the Docker images
- PostgreSQL 14 or higher
- A Google Cloud project (for OAuth — optional)
- An SMTP email service (Gmail, Resend, etc. — for OTP emails)

---

### 1. Clone the repository

```bash
git clone https://github.com/gau-rav-001/Fintech-App.git
```

---

### 2. Frontend Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs at → **http://localhost:5173**

Authentication uses the backend API. Vite forwards `/api` to the backend running on port `5000`. The OTP preview is available in development.

---

### 3. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `/backend`:

```env
# Server
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smartfinance
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false

# JWT
JWT_SECRET=your_super_secret_key_minimum_32_chars
JWT_EXPIRES_IN=7d

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Optional real email delivery for local development
EMAIL_MODE=mock
EMAIL_FROM=
RESEND_API_KEY=
```

---

### 4. Database Setup

```bash
# Create the database in PostgreSQL
psql -U postgres -c "CREATE DATABASE smartfinance;"

# Run migrations (creates all tables)
npm run db:migrate

# Seed demo data (optional)
npm run db:seed
```

---

### 5. Start the backend

```bash
npm run dev       # development (nodemon, auto-restart)
# or
npm start         # production
```

Backend API runs at → **http://localhost:5000**
Health check → **http://localhost:5000/health**

---

## 🔑 Authentication Flow

```
User enters email + password
        ↓
Backend verifies credentials
        ↓
6-digit OTP sent to email (via Nodemailer)
        ↓
User enters OTP → verified
        ↓
JWT token issued → stored in localStorage
        ↓
Protected routes accessible
```

**Google OAuth flow:**
```
User clicks "Sign in with Google"
        ↓
Redirected to Google consent screen
        ↓
Google redirects to /api/auth/google/callback
        ↓
One-time code generated (60s expiry)
        ↓
Frontend calls POST /api/auth/exchange-code
        ↓
JWT token returned
```

---

## 📡 API Reference

### Auth — `/api/auth`

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/signup` | Register new user | — |
| POST | `/login` | Login with email + password | — |
| POST | `/verify-otp` | Verify 6-digit OTP | — |
| POST | `/resend-otp` | Resend OTP (5/15min limit) | — |
| POST | `/exchange-code` | Exchange Google OAuth code for JWT | — |
| GET | `/google` | Initiate Google OAuth | — |
| GET | `/google/callback` | Google OAuth callback | — |
| GET | `/me` | Get current user | ✅ JWT |
| POST | `/logout` | Revoke token + logout | ✅ JWT |

### User — `/api/user`

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/onboarding` | Submit full financial profile | ✅ JWT |
| GET | `/profile` | Get user profile | ✅ JWT |
| PUT | `/update` | Update profile fields | ✅ JWT |
| POST | `/change-password` | Change password | ✅ JWT |
| GET | `/dashboard/summary` | Get dashboard data | ✅ JWT + Profile |

### Admin — `/api/admin`

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/users` | List all users | ✅ Admin |
| GET | `/users/:id` | Get user detail | ✅ Admin |
| GET | `/analytics` | Platform analytics | ✅ Admin |

### Content — `/api/content`

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/webinars` | List webinars | — |
| POST | `/webinars` | Create webinar | ✅ Admin |
| PUT | `/webinars/:id` | Update webinar | ✅ Admin |
| DELETE | `/webinars/:id` | Delete webinar | ✅ Admin |
| GET | `/news` | List news updates | — |
| POST | `/news` | Publish article | ✅ Admin |
| GET | `/videos` | List video resources | — |
| POST | `/videos` | Add video | ✅ Admin |

---

## 🖥️ Pages & Features

### 🏠 Home (`/`)
- Hero section with animated CTAs
- Services overview carousel
- SIP & Lumpsum calculator widgets
- Testimonials section
- Financial webinar previews

### 📊 Dashboard (`/dashboard`)
- Net worth summary card
- Asset breakdown: savings, mutual funds, stocks, real estate, gold, PPF
- Liabilities: home loan, car loan, personal loan, credit card
- Active SIP funds with returns
- Financial goals with progress bars
- Monthly income vs expense chart
- Insurance coverage status

### 🧭 Onboarding (`/onboarding`)
- Multi-step wizard:
  1. Personal info (DOB, gender, city, occupation)
  2. Income details (monthly, source, growth %)
  3. Risk profile (tolerance, experience, investment style, time horizon)
  4. Assets & investments
  5. Loans & liabilities
  6. Insurance coverage
  7. Financial goals

### 📋 Financial Planner (`/planner`)
- Monthly budget allocation
- Expense category breakdown with icons
- Savings rate calculator
- Goal-based investment suggestions

### 🛡️ Insurance (`/insurance`)
- Life insurance coverage checker
- Health insurance gap analysis
- Vehicle & home insurance status
- Recommended coverage calculator

### 🧮 Calculators
- **SIP Calculator** (`/sip-calculator`) — Monthly investment → future value
- **Lumpsum Calculator** (`/lumpsum-calculator`) — One-time investment projector

### 📹 Webinars (`/webinars`)
- Live, upcoming, and past webinar listings
- Speaker info, date, time, registration link
- Filter by status

### 🔐 Admin Portal (`/admin/portal`)
- **Overview tab** — KPI cards, platform health, asset distribution, recent users
- **Users tab** — Searchable user list, full financial profile viewer (collapsible sections: financial overview, loans, insurance, goals, SIP funds, expenses)
- **Webinars tab** — Create / edit / delete webinars with status management
- **News tab** — Publish / edit / delete articles with category & urgency flags
- **Videos tab** — Add / edit / delete YouTube video resources with auto-thumbnail

---

## 🗄️ Database Schema (Key Tables)

```sql
users              -- Core auth + profile data
user_profiles      -- Extended financial onboarding data
user_goals         -- Financial goals with targets
user_investments   -- SIP funds, stocks, real estate
user_loans         -- Home, car, personal loan records
user_insurance     -- Life, health, vehicle, home coverage
content_items      -- Webinars, news articles, videos
admin_users        -- Separate admin accounts
otp_records        -- Temporary OTP store (TTL via cron)
revoked_tokens     -- JWT revocation list
```

---

## 🔒 Security

- **Passwords** hashed with `bcryptjs` (12 salt rounds)
- **JWT tokens** signed with `HS256`, revoked on logout
- **OTP** expires in 5 minutes, max 3 attempts
- **Rate limiting**: 300 req/15min global, 20 req/15min auth, 5 req/15min OTP
- **Helmet** sets `X-Content-Type-Options`, `X-Frame-Options`, HSTS, CSP
- **CORS** locked to `CLIENT_URL` in production
- **Input validation** on every route via `express-validator`
- **Timing-safe** login (constant-time bcrypt compare prevents user enumeration)

---

## 🌍 Environment Variables Summary

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | No | Backend port (default: 5000) |
| `CLIENT_URL` | Yes (prod) | Frontend origin for CORS |
| `DB_HOST` | Yes | PostgreSQL host |
| `DB_NAME` | Yes | Database name |
| `DB_USER` | Yes | DB user |
| `DB_PASSWORD` | Yes | DB password |
| `JWT_SECRET` | Yes | Min 32 character secret |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth |
| `EMAIL_FROM` | Yes (prod) | Verified sender address |
| `RESEND_API_KEY` | Yes for Resend | HTTPS email delivery credentials |
| `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASS` | Yes for SMTP | SMTP settings if using SMTP for delivery |

---

## 📦 Scripts

### Frontend
```bash
npm run dev        # Start dev server (Vite HMR)
npm run build      # Production build → dist/
```

### Backend
```bash
npm run dev        # nodemon dev server
npm start          # Production start
npm run db:migrate # Create all tables
npm run db:seed    # Insert demo data
```

---

## 🐛 Known Issues Fixed

| # | File | Issue | Fix |
|---|------|-------|-----|
| 1 | `authController.js` | `bcrypt` used but never imported → `ReferenceError` on every login | Added `require("bcryptjs")` |
| 2 | `authController.js` | Timing-attack vulnerability in login comparison | Constant-time comparison restructured |
| 3 | `authController.js` | `tempCodes` map populated but no exchange endpoint | Added `exchangeCode` handler |
| 4 | `userRoutes.js` | `router.put("/update")` defined after `module.exports` (dead code, no validation) | Merged into single correct definition |
| 5 | `authRoutes.js` | Missing `POST /exchange-code` route | Registered exchange-code endpoint |
| 6 | `authService.ts` | Passwords stored as plaintext strings in localStorage | SHA-256 hashing via `crypto.subtle` |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch — `git checkout -b feature/your-feature`
3. Commit your changes — `git commit -m "Add: your feature"`
4. Push to the branch — `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is for educational and portfolio purposes.
See [ATTRIBUTIONS.md](./ATTRIBUTIONS.md) for third-party library credits.

---

## 👨‍💻 Author

Built with ❤️ using React, Node.js, and PostgreSQL.

> SmartFinance — making personal finance simple, visual, and actionable for every Indian household.
