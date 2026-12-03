# CareerOS — Gap Analysis (Reference Model vs Current Repo)

> Note: `/reference/` folder was not present in the workspace at start of analysis; this gap analysis compares the full reference specification in the master prompt against the inspected repository (`d:\hackathon`).

## 1. Feature & Page Comparison

| Reference Feature / Route | Status | Current Repo Files | Effort |
|---|---|---|---|
| `/` Landing (Hero 3 CTAs, ticker, 7-step story, 8 area cards, principles) | **Partial** | `frontend/src/pages/WelcomePage.tsx` | Medium |
| `/onboard` Ch 01 My Profile (4-step wizard, RIASEC 12-stmt quiz, Resume import) | **Partial** | `frontend/src/pages/OnboardingPage.tsx` | High |
| `/test-drive` Ch 02 Test Drive (3-min roleplay, instinctScore 0–100) | **Missing** | — (currently `DiscoverPage.tsx` experiments) | High |
| `/futures` Ch 03 Parallel Futures (2 careers side-by-side + EN/HI/TE Parent Brief) | **Missing** | — (partially `DiscoverPage.tsx`) | High |
| `/roadmap` Ch 04 Roadmap (milestones + reroute proposals with approval) | **Partial** | `frontend/src/pages/RoadmapPage.tsx`, `roadmap.service.ts` | Medium |
| `/proof` Ch 05 Proof of Work (GitHub public API read + viva + verified skills) | **Missing** | `SkillProofPage.tsx` (has 4 stages, lacks GitHub API + viva) | High |
| `/gap` Ch 06 Gap Compiler (paste JD -> Hireability score, gaps, 4-week sprint -> roadmap) | **Missing** | `LearnPage.tsx` (has basic skill-gap only) | High |
| `/resume` Ch 07 Resume Studio (truthful resume, LinkedIn headline/About, 30s pitch) | **Missing** | `ProfessionalIdentityPage.tsx` | Medium |
| `/interview` Ch 08 Interview Coach (5 questions, voice/text answer, score + stronger sample) | **Missing** | `InternshipsPage.tsx` | High |
| `/agent` Ch 09 Agent HQ (Explorer/Planner/Scout/Verifier/Advocate + approvals + Telegram) | **Partial** | `AgentPage.tsx`, `agent.service.ts`, `weekly.service.ts` | Medium |
| `/base-camp` Dashboard (Readiness /100 weighted, Plan my day, Up next, deadlines) | **Partial** | `OverviewPage.tsx` | High |
| `/opportunities` Opportunities + Application Tracker | **Partial** | `OpportunitiesPage.tsx`, `opportunities.service.ts` | Medium |
| `/account` Account (profile, language EN/HI/TE, export data, delete data) | **Partial** | `ProfilePage.tsx` | Medium |
| Global "Ask CareerOS" chat widget (4 starter prompts, voice, EN/HI/TE read-aloud) | **Missing** | — | Medium |
| 9-chapter AppShell (dotted route line, ticks, journey progress, sticky bar, Next chapter) | **Partial** | `AppShell.tsx`, `Sidebar.tsx` | Medium |
| Per-panel ErrorBoundary | **Missing** | — | Low |
| Two Demo Personas (Ananya & Rohit) with 1-click load & "Back to my profile" | **Missing** | — | High |
| Groq `llm.ts` service (Llama 3.3 70B + 3.1 8B fallback + Zod + cache + rate limit) | **Missing** | Currently `gemini-2.0-flash` in `discover`/`roadmap`/`agent` | Medium |

## 2. Reference Weaknesses We Will Fix in CareerOS
1. **No real backend:** Reference relies on client-side logic; CareerOS uses Node/Express + Zod + Supabase PostgreSQL.
2. **Only localStorage:** CareerOS persists all student data, sessions, and progress in Supabase PostgreSQL (with demo personas isolated cleanly).
3. **Thin accessibility checks:** We will enforce semantic landmarks, skip-to-content link, `focus-visible` rings, `aria-live` announcements, `>= 4.5:1` contrast, and `prefers-reduced-motion`.
4. **No tests:** We will add backend route/service tests and frontend flow tests.
5. **Unlabelled sample data:** All sample opportunities and demo personas are explicitly badged as sample/demo data.
6. **Hard-coded city list:** Allow free-text city/state input alongside Indian city suggestions.
