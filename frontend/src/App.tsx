import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/ui/LoadingState';
import { WelcomePage } from './pages/WelcomePage';

const BaseCampPage = lazy(() =>
  import('./pages/BaseCampPage').then((m) => ({ default: m.BaseCampPage }))
);
const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const TestDrivePage = lazy(() =>
  import('./pages/TestDrivePage').then((m) => ({ default: m.TestDrivePage }))
);
const ParallelFuturesPage = lazy(() =>
  import('./pages/ParallelFuturesPage').then((m) => ({ default: m.ParallelFuturesPage }))
);
const RoadmapPage = lazy(() =>
  import('./pages/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const SkillProofPage = lazy(() =>
  import('./pages/SkillProofPage').then((m) => ({ default: m.SkillProofPage }))
);
const GapCompilerPage = lazy(() =>
  import('./pages/GapCompilerPage').then((m) => ({ default: m.GapCompilerPage }))
);
const ProfessionalIdentityPage = lazy(() =>
  import('./pages/ProfessionalIdentityPage').then((m) => ({
    default: m.ProfessionalIdentityPage,
  }))
);
const InterviewCoachPage = lazy(() =>
  import('./pages/InterviewCoachPage').then((m) => ({ default: m.InterviewCoachPage }))
);
const AgentPage = lazy(() =>
  import('./pages/AgentPage').then((m) => ({ default: m.AgentPage }))
);
const OpportunitiesPage = lazy(() =>
  import('./pages/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const DiscoverPage = lazy(() =>
  import('./pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const LearnPage = lazy(() =>
  import('./pages/LearnPage').then((m) => ({ default: m.LearnPage }))
);
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);

function ProtectedRoutes() {
  const { student, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <LoadingState label="Restoring your CareerOS workspace..." />
      </div>
    );
  }

  if (!student) {
    return <Navigate to="/" replace />;
  }

  return <AppShell />;
}

function PublicWelcome() {
  const { student, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <LoadingState label="Loading CareerOS..." />
      </div>
    );
  }

  if (student) {
    return <Navigate to="/base-camp" replace />;
  }

  return <WelcomePage />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingState label="Loading chapter..." />}>
          <Routes>
            <Route path="/" element={<PublicWelcome />} />
            <Route element={<ProtectedRoutes />}>
              <Route path="/base-camp" element={<BaseCampPage />} />
              <Route path="/overview" element={<BaseCampPage />} />
              <Route path="/onboard" element={<OnboardingPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/test-drive" element={<TestDrivePage />} />
              <Route path="/futures" element={<ParallelFuturesPage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/proof" element={<SkillProofPage />} />
              <Route path="/skillproof" element={<SkillProofPage />} />
              <Route path="/gap" element={<GapCompilerPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/resume" element={<ProfessionalIdentityPage />} />
              <Route path="/identity" element={<ProfessionalIdentityPage />} />
              <Route path="/interview" element={<InterviewCoachPage />} />
              <Route path="/internships" element={<InterviewCoachPage />} />
              <Route path="/agent" element={<AgentPage />} />
              <Route path="/opportunities" element={<OpportunitiesPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/profile" element={<AccountPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
