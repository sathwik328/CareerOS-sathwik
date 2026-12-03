# CareerOS Backend

## Setup
1. Copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (and `GEMINI_API_KEY` for AI features in Phase 2+).
2. Run the SQL migrations in `migrations/` inside your Supabase SQL Editor in order:
   - `001_initial_schema.sql`
   - `002_phase2_onboarding_discover.sql`
3. Install dependencies: `npm install`
4. Start development server: `npm run dev`
