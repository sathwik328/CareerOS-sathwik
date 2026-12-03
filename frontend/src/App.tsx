import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/ui/LoadingState';
import { WelcomePage } from './pages/WelcomePage';
import { OverviewPage } from './pages/OverviewPage';
import { ProfilePage } from './pages/ProfilePage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { LearnPage } from './pages/LearnPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SkillProofPage } from './pages/SkillProofPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { ProfessionalIdentityPage } from './pages/ProfessionalIdentityPage';
import { InternshipsPage } from './pages/InternshipsPage';
import { AgentPage } from './pages/AgentPage';

function ProtectedRoutes() {
  const { student, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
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
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <LoadingState label="Loading CareerOS..." />
      </div>
    );
  }

  if (student) {
    return <Navigate to="/overview" replace />;
  }

  return <WelcomePage />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicWelcome />} />
          <Route element={<ProtectedRoutes />}>
            <Route path="/overview" element={<OverviewPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/skillproof" element={<SkillProofPage />} />
            <Route path="/opportunities" element={<OpportunitiesPage />} />
            <Route path="/identity" element={<ProfessionalIdentityPage />} />
            <Route path="/internships" element={<InternshipsPage />} />
            <Route path="/agent" element={<AgentPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
