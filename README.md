# CareerOS — From Career Confusion to Career Clarity

CareerOS is an AI-powered personal career progression companion for students. Instead of acting as a generic chatbot or static roadmap, CareerOS remembers where a student stands, helps them test career directions through practical experiments, builds evidence-backed skills, and continuously guides what they should do next.

## Implemented Modules
- **Welcome & Demo Identity:** Cryptographically secure backend-managed sessions with 7-day expiration and explicit logout revocation.
- **10-Question Onboarding:** Captures education, academic year, branch, interests, known skills, skill level, projects, hackathons, weekly hours, and difficulties with partial-save persistence.
- **Discover & Career Experiment Lab:** Profile-matched career directions, side-by-side comparison, goal confirmation, hands-on Career Experiments, and an Exploration Report.
- **My Roadmap:** Short, medium, and long-term milestones tailored to student profile and experiments, with evidence-gated completion.
- **Learn & Upskill:** Skill-gap analysis and actionable learning tasks sized to weekly availability.
- **My Projects:** Skill-matched project recommendations, independent milestone tracking, and GitHub/demo URL showcase.
- **SkillProof Passport:** Evidence-based skill progression (`Interested` → `Learning` → `Practiced` → `Demonstrated`). *Note: SkillProof is a personal progression passport, not an official certification.*
- **Career Agent, Weekly Planner & Adaptive Recovery Planner:** Context-aware recommendations, weekly plans respecting available hours, and approval-gated recovery plans for missed tasks.
- **Opportunities:** Browse, filter, and save opportunities. *Note: Currently seeded with clearly labeled `sample_demo` records until a live external opportunity source is integrated.*

## Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, React Router v7
- **Backend:** Node.js, Express, TypeScript, Zod, Helmet, CORS, Express Rate Limit
- **Database:** Supabase PostgreSQL with Row-Level Security (default-deny for client roles)
- **AI:** Google Gemini API (`gemini-2.0-flash`) via backend with Zod validation and deterministic fallback

## Project Structure
```text
d:\hackathon\
├── backend/
│   ├── migrations/          # 001 through 005 SQL migrations
│   └── src/
│       ├── config/          # env.ts, db.ts
│       ├── controllers/     # students.controller.ts
│       ├── middleware/      # auth.ts, errorHandler.ts, rateLimit.ts, validate.ts
│       ├── routes/          # health, auth, students, discover, roadmap, learning, projects, skillproof, agent, opportunities
│       ├── schemas/         # Zod request schemas
│       └── services/        # Business logic & AI orchestration
└── frontend/
    └── src/
        ├── api/             # Typed API clients
        ├── components/      # Design system UI & AppShell/Sidebar
        ├── context/         # AuthContext
        ├── pages/           # All 9+ application screens
        └── types/           # Shared TypeScript types
```

## Prerequisites
- Node.js 20+ and npm 10+
- A Supabase project (PostgreSQL)
- Optional: Google Gemini API key

## Setup & Installation

### 1. Supabase Setup & Migrations
Run the SQL files in `backend/migrations/` in your Supabase SQL Editor **in exact order**:
1. `001_initial_schema.sql`
2. `002_phase2_onboarding_discover.sql`
3. `003_phase3_roadmap_learn.sql`
4. `004_phase4_projects_skillproof.sql`
5. `005_phase5_agent_weekly_recovery_opportunities.sql`

### 2. Backend Configuration
```powershell
cd backend
cp .env.example .env
# Edit .env with your SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and optional GEMINI_API_KEY
npm install
npm run dev
```

### 3. Frontend Configuration
```powershell
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Build & Test Commands
```powershell
# Backend
cd backend
npm run typecheck
npm run build
npm test

# Frontend
cd frontend
npm run typecheck
npm run build
```

## Security Considerations
- `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are strictly backend-only.
- Client-facing RLS is default-deny; the backend enforces session token verification (SHA-256 hashed) and student ownership on every protected endpoint.
- `POST /api/students` is rate-limited; `helmet` and strict CORS are enabled.

## Known Limitations & Demo Data
- **Opportunities:** Seeded with `sample_demo` records; no live external hackathon/job API is connected yet.
- **Live DB Verification:** Requires valid `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`.
