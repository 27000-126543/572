import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { useProjectStore } from './store/useProjectStore';
import { ConflictModal } from './components/modals/ConflictModal';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TopologyPage from './pages/TopologyPage';
import SceneWorkspacePage from './pages/SceneWorkspacePage';
import VersionHistoryPage from './pages/VersionHistoryPage';
import PermissionPage from './pages/PermissionPage';
import AnnotationCenterPage from './pages/AnnotationCenterPage';
import NotFoundPage from './pages/NotFoundPage';

function ProtectedRoute({ children, requireRole }: { children: React.ReactNode; requireRole?: string[] }) {
  const location = useLocation();
  const currentUser = useAuthStore((s) => s.currentUser);

  useEffect(() => {
    if (!currentUser && location.pathname !== '/login') {
      useAuthStore.getState().login('admin');
    }
  }, [currentUser, location.pathname]);

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireRole && !requireRole.includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function ProjectRedirect() {
  const { projectId } = useParams();
  return <Navigate to={`/project/${projectId}/topology`} replace />;
}

function SceneFirstRedirect() {
  const { projectId } = useParams();
  const [sceneId, setSceneId] = useState<string | null>(null);
  const { fetchScenes, scenes } = useProjectStore();

  useEffect(() => {
    let mounted = true;
    fetchScenes(projectId!).then(() => {
      if (!mounted) return;
      const projectScenes = useProjectStore.getState().scenes.filter(s => s.projectId === projectId);
      if (projectScenes.length > 0) {
        setSceneId(projectScenes[0].id);
      }
    });
    return () => { mounted = false; };
  }, [projectId, fetchScenes]);

  if (!sceneId) {
    return <div className="flex h-screen items-center justify-center">加载中...</div>;
  }

  return <Navigate to={`/project/${projectId}/scene/${sceneId}`} replace />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="/project/:projectId" element={<ProjectRedirect />} />

        <Route
          path="/project/:projectId/topology"
          element={
            <ProtectedRoute>
              <TopologyPage />
            </ProtectedRoute>
          }
        />

        <Route path="/project/:projectId/scene/first" element={<SceneFirstRedirect />} />

        <Route
          path="/project/:projectId/scene/:sceneId"
          element={
            <ProtectedRoute>
              <SceneWorkspacePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/project/:projectId/versions"
          element={
            <ProtectedRoute>
              <VersionHistoryPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/project/:projectId/permissions"
          element={
            <ProtectedRoute requireRole={['admin']}>
              <PermissionPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/project/:projectId/annotations"
          element={
            <ProtectedRoute>
              <AnnotationCenterPage />
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <ConflictModal />
    </Router>
  );
}
