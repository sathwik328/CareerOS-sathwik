# NextStep — From Career Confusion to Career Clarity

**Former name:** CareerOS  
**Repository:** https://github.com/sathwik328/NextStep  

NextStep is an AI-powered personal career companion that understands an individual student and continuously guides them through one connected journey:

**Discover → Plan → Learn → Build → Demonstrate → Explore Opportunities → Prepare → Progress**

## The Eight Official CareerOS Building Blocks
1. **Discover (`/discover`):** Deterministic career-fit recommendations, side-by-side comparison, Career Experiment Lab, and Exploration Report.
2. **Roadmap (`/roadmap`):** Short, medium, and long-term milestones tailored to background and experiments, with evidence-gated completion.
3. **Learn & Upskill (`/learn`):** Skill-gap analysis and actionable learning tasks sized to weekly availability.
4. **Build & Showcase (`/projects`):** Skill-matched project recommendations, milestone tracking, and GitHub repository showcase.
5. **Opportunities (`/opportunities`):** Filterable hackathons, competitions, and workshops (sample demo records clearly labeled).
6. **Professional Identity (`/identity`):** Readiness checklist, real-data bio summary, and GitHub showcase.
7. **Internships & Jobs (`/internships`):** Transparent readiness evaluation, role skill requirements, and interview preparation.
8. **AI Career Agent (`/agent`):** Context-aware recommendations, Weekly Action Plan, and Adaptive Recovery Planner.

Plus **SkillProof (`/skillproof`)**: Evidence-based progression (`Interested` → `Learning` → `Practiced` → `Demonstrated`). *Personal progression passport, not an official certification.*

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
