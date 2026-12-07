import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './features/auth/LoginPage';
import { lazy, Suspense } from 'react';
import Card from './components/ui/Card';
import Logo from './components/common/Logo';

const ForgotPasswordPage = lazy(() => import('./features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./features/auth/ResetPasswordPage'));

export default function App() {
  return (
    <BrowserRouter>
      <a href="#main" className="sr-only focus:not-sr-only focus:block focus:p-4">Aller au contenu</a>
      <Suspense fallback={<main id="main" role="status" className="flex min-h-svh items-center justify-center bg-surface text-brand">Chargement…</main>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<main id="main" className="min-h-svh bg-surface p-6 sm:p-12"><Logo /><Card className="mx-auto mt-12 max-w-2xl"><h1 className="text-2xl font-semibold">Tableau de bord</h1><p className="mt-3 text-slate-600">Votre espace de gestion sera disponible prochainement.</p></Card></main>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
