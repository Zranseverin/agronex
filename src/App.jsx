import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './features/auth/LoginPage';
import { lazy, Suspense } from 'react';

const ForgotPasswordPage = lazy(() => import('./features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./features/auth/ResetPasswordPage'));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));

export default function App() {
  return (
    <BrowserRouter>
      <a href="#main" className="sr-only focus:not-sr-only focus:block focus:p-4">Aller au contenu</a>
      <Suspense fallback={<main id="main" role="status" className="flex min-h-svh items-center justify-center bg-surface text-brand">Chargement…</main>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/campagnes" element={<DashboardPage campaignMode="list" />} />
        <Route path="/campagnes/nouvelle" element={<DashboardPage campaignMode="create" />} />
        <Route path="/campagnes/:id" element={<DashboardPage campaignMode="detail" />} />
        <Route path="/campagnes/:id/modifier" element={<DashboardPage campaignMode="edit" />} />
        <Route path="/mon-profil" element={<DashboardPage userProfile />} />
        <Route path="/administration/configuration" element={<DashboardPage configuration />} />
        <Route path="/magasin/profil" element={<DashboardPage magasinProfile />} />
        <Route path="/administration/magasin" element={<DashboardPage magasinProfile editMagasin />} />
        <Route path="/administration/comptes/nouveau" element={<DashboardPage createUser />} />
        <Route path="/administration/roles" element={<DashboardPage rolesPermissions />} />
        <Route path="/administration/modules-actions" element={<DashboardPage modulesActions />} />
        <Route path="/administration/journal-audit" element={<DashboardPage journal="audit" />} />
        <Route path="/administration/journal-audit/:id" element={<DashboardPage journal="audit" />} />
        <Route path="/administration/journal-connexions" element={<DashboardPage journal="connexions" />} />
        <Route path="/administration/journal-connexions/:id" element={<DashboardPage journal="connexions" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
