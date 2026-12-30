import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useLayoutEffect } from 'react';
import { useAuth } from './modules/auth/AuthContext.jsx';
import { useAdminAuth } from './modules/auth/AdminAuthContext.jsx';
import { useTheme, resolvePanel } from './context/ThemeProvider.jsx';
import { LandingPage } from './modules/website/LandingPage.jsx';
import { LegalPage } from './modules/website/LegalPage.jsx';
import { LoginPage } from './modules/auth/LoginPage.jsx';
import { RegisterPage } from './modules/auth/RegisterPage.jsx';
import { ForgotPasswordPage } from './modules/auth/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from './modules/auth/ResetPasswordPage.jsx';
import { AdminLoginPage } from './modules/auth/AdminLoginPage.jsx';
import { AdminForgotPasswordPage } from './modules/auth/AdminForgotPasswordPage.jsx';
import { AdminResetPasswordPage } from './modules/auth/AdminResetPasswordPage.jsx';
import { UserDashboardLayout } from './modules/user-dashboard/UserDashboardLayout.jsx';
import { AdminDashboardLayout } from './modules/admin-dashboard/AdminDashboardLayout.jsx';
import { AdminShellSkeleton } from './modules/admin-dashboard/AdminSkeleton.jsx';
import { DashboardSkeleton } from './modules/user-dashboard/DashboardSkeleton.jsx';
import { PlannerSkeleton } from './modules/planner/PlannerSkeleton.jsx';
import { WorkoutLogSkeleton } from './modules/workout-logger/WorkoutLogSkeleton.jsx';
import { ProfileSkeleton } from './modules/user-dashboard/ProfileSkeleton.jsx';
import { TrophySkeleton } from './modules/gamification/index.jsx';
import { SkeletonShell, SkeletonHero, SkeletonStats, SkeletonRows } from './common/components/Skeleton.jsx';
import { TelegramMiniApp, WebsiteDetailedWorkout } from './modules/telegram/TelegramPages.jsx';

function UserRoute({ children }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) {
    let content = <DashboardSkeleton />;
    if (pathname.startsWith('/planner')) content = <PlannerSkeleton />;
    else if (pathname.startsWith('/log') || pathname.startsWith('/workout/')) content = <WorkoutLogSkeleton />;
    else if (pathname.startsWith('/profile')) content = <ProfileSkeleton />;
    else if (pathname.startsWith('/dashboard/trophies')) content = <TrophySkeleton />;
    else if (pathname.startsWith('/history') || pathname.startsWith('/progress')) {
      content = (
        <div className="gw-sk-page">
          <SkeletonHero />
          <SkeletonStats count={4} />
          <SkeletonRows count={4} card />
        </div>
      );
    }
    return <SkeletonShell>{content}</SkeletonShell>;
  }
  if (!user) return <Navigate to="/auth/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { admin, loading } = useAdminAuth();
  if (loading) return <AdminShellSkeleton />;
  if (!admin || !['admin', 'superadmin'].includes(admin.role)) return <Navigate to="/admin/login" replace />;
  return children;
}

function ThemeSync() {
  const location = useLocation();
  const { setPanel } = useTheme();
  useLayoutEffect(() => {
    setPanel(resolvePanel(location.pathname));
  }, [location.pathname, setPanel]);
  return null;
}

export default function App() {
  return (
    <>
      <ThemeSync />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/forgot-password" element={<AdminForgotPasswordPage />} />
        <Route path="/admin/reset-password" element={<AdminResetPasswordPage />} />
        <Route path="/dashboard/*" element={<UserRoute><UserDashboardLayout /></UserRoute>} />
        <Route path="/planner" element={<UserRoute><UserDashboardLayout initialView="planner" /></UserRoute>} />
        <Route path="/log" element={<UserRoute><UserDashboardLayout initialView="log" /></UserRoute>} />
        <Route path="/history" element={<UserRoute><UserDashboardLayout initialView="history" /></UserRoute>} />
        <Route path="/progress" element={<UserRoute><UserDashboardLayout initialView="progress" /></UserRoute>} />
        <Route path="/profile" element={<UserRoute><UserDashboardLayout initialView="profile" /></UserRoute>} />
        <Route path="/telegram" element={<TelegramMiniApp />} />
        <Route path="/workout/:id" element={<UserRoute><WebsiteDetailedWorkout /></UserRoute>} />
        <Route path="/admin/*" element={<AdminRoute><AdminDashboardLayout /></AdminRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
