import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { PublicLayout } from '../components/layout/PublicLayout'
import { ScrollToTop } from '../components/layout/ScrollToTop'
import { AuthProvider } from '../features/auth/AuthProvider'
import { AdminRoute } from '../features/auth/AdminRoute'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import { PublicOnlyRoute } from '../features/auth/PublicOnlyRoute'
import { LandingPage } from '../pages/LandingPage'
import { NotFoundPage } from '../pages/NotFoundPage'

const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
)
const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
)
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((module) => ({
    default: module.RegisterPage,
  })),
)
const EducationPage = lazy(() =>
  import('../pages/EducationPage').then((module) => ({
    default: module.EducationPage,
  })),
)
const EducationArticlePage = lazy(() =>
  import('../pages/EducationArticlePage').then((module) => ({
    default: module.EducationArticlePage,
  })),
)
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  })),
)
const ScreeningV2Page = lazy(() =>
  import('../pages/ScreeningV2Page').then((module) => ({
    default: module.ScreeningV2Page,
  })),
)
const ScreeningHistoryPage = lazy(() =>
  import('../pages/ScreeningHistoryPage').then((module) => ({
    default: module.ScreeningHistoryPage,
  })),
)
const ScreeningDetailPage = lazy(() =>
  import('../pages/ScreeningDetailPage').then((module) => ({
    default: module.ScreeningDetailPage,
  })),
)
const TtdChecklistPage = lazy(() =>
  import('../pages/TtdChecklistPage').then((module) => ({
    default: module.TtdChecklistPage,
  })),
)
const PrivacyPage = lazy(() =>
  import('../pages/PrivacyPage').then((module) => ({
    default: module.PrivacyPage,
  })),
)
const ConsentPage = lazy(() =>
  import('../pages/ConsentPage').then((module) => ({
    default: module.ConsentPage,
  })),
)
const ForgotPasswordPage = lazy(() =>
  import('../pages/ForgotPasswordPage').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
)
const ResetPasswordPage = lazy(() =>
  import('../pages/ResetPasswordPage').then((module) => ({
    default: module.ResetPasswordPage,
  })),
)
const AuthCallbackPage = lazy(() =>
  import('../pages/AuthCallbackPage').then((module) => ({
    default: module.AuthCallbackPage,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('../pages/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
)
const AdminRespondentDetailPage = lazy(() =>
  import('../pages/AdminRespondentDetailPage').then((module) => ({
    default: module.AdminRespondentDetailPage,
  })),
)

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="education" element={<EducationPage />} />
          <Route path="education/:slug" element={<EducationArticlePage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="auth/callback" element={<AuthCallbackPage />} />
          <Route element={<PublicOnlyRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="consent" element={<ConsentPage />} />
            <Route path="screening" element={<ScreeningV2Page />} />
            <Route path="screening/history" element={<ScreeningHistoryPage />} />
            <Route path="screening/history/:id" element={<ScreeningDetailPage />} />
            <Route path="ttd" element={<TtdChecklistPage />} />
          </Route>
        </Route>
        <Route element={<AdminRoute />}>
          <Route element={<AppLayout />}>
            <Route path="admin" element={<AdminDashboardPage />} />
            <Route
              path="admin/siswi/:sessionId"
              element={<AdminRespondentDetailPage />}
            />
          </Route>
        </Route>
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
