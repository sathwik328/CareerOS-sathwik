# CareerOS — AI Career Companion for Indian Students

**Tagline:** From career confusion to career clarity  
**Repository:** https://github.com/sathwik328/NextStep  

CareerOS is a full-stack, 9-chapter AI career progression system built for Indian students (Class 10 through Postgraduate). It pairs **deterministic scoring, prerequisite checking, and workload math** with **Groq (`llama-3.3-70b-versatile` + `llama-3.1-8b-instant` fallback)** for bounded, schema-validated personalization.

---

## Architecture
```text
React 19 + Vite + Tailwind v4 (frontend/)
   │  HTTPS / Bearer Session Token
   ▼
Node.js + Express + Zod (backend/)
   ├── Deterministic Engines (Readiness /100, Gap Compiler, Weekly Planner, Recovery)
   ├── Centralized Groq LLM Service (src/services/llm.ts -> JSON mode + Zod + Cache)
   └── Supabase PostgreSQL (Migrations 001–007, Default-Deny RLS)
```

---

## The 9 Chapters + Base Camp
| Route | Chapter | Core Question |
|---|---|---|
| `/base-camp` | Base Camp | Career Readiness Score (/100), Plan My Day (15/30/60/120m), Deadlines |
| `/onboard` | 01 My Profile | Who am I? (Wizard + Resume import) |
| `/test-drive` | 02 Test Drive | What fits me? (3-min roleplay + instinct score) |
| `/futures` | 03 Parallel Futures | Which future? (Side-by-side + EN/HI/TE Parent Brief) |
| `/roadmap` | 04 Roadmap | How do I get there? (Milestones + Reroute proposals) |
| `/proof` | 05 Proof of Work | Can I prove my skills? (GitHub public API + Viva) |
| `/gap` | 06 Gap Compiler | Am I ready? (JD Hireability + 4-week sprint -> Roadmap) |
| `/resume` | 07 Resume Studio | How do I present myself? (Truthful resume + 30s pitch) |
| `/interview` | 08 Interview Coach | Can I crack the interview? (5 Qs + Voice/Text + Sample) |
| `/agent` | 09 Agent HQ | Who keeps me on track? (Weekly cycle + Recovery approvals) |

---

## 5-Minute Local Setup

### 1. Supabase Migrations (Run in SQL Editor in order)
Execute `backend/migrations/`:
1. `001_initial_schema.sql`
2. `002_phase2_onboarding_discover.sql`
3. `003_phase3_roadmap_learn.sql`
4. `004_phase4_projects_skillproof.sql`
5. `005_phase5_agent_weekly_recovery_opportunities.sql`
6. `006_email_password_auth.sql`
7. `007_careeros_chapters.sql`

### 2. Environment Variables
- `backend/.env`: `PORT=4000`, `FRONTEND_URL=http://localhost:5173`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, optional `GROQ_API_KEY`, `GROQ_MODEL=llama-3.3-70b-versatile`.
- `frontend/.env`: `VITE_API_URL=http://localhost:4000/api`.

### 3. Run & Test
```powershell
npm --prefix backend install
npm --prefix frontend install
npm run dev      # Starts backend (:4000) & frontend (:5173)
npm run build    # Builds both backend & frontend
npm test         # Runs backend unit tests & frontend typecheck
```

## Demo Personas (Sample Data)
Click **Follow Ananya's Story (Class 10)** or **Jump to Rohit's Story (3rd Yr IT)** on the landing page or Base Camp to explore pre-populated student journeys.
