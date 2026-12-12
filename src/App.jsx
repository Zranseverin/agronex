import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './features/auth/LoginPage';
import { lazy, Suspense } from 'react';

const ForgotPasswordPage = lazy(() => import('./features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./features/auth/ResetPasswordPage'));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));

const CampaignList = lazy(() => import('./features/campagnes/index'));
const CampaignCreate = lazy(() => import('./features/campagnes/create'));
const CampaignView = lazy(() => import('./features/campagnes/view'));
const CampaignEdit = lazy(() => import('./features/campagnes/edit'));
const ProductList = lazy(() => import('./features/produits/index'));
const ProductCreate = lazy(() => import('./features/produits/create'));
const ProductView = lazy(() => import('./features/produits/view'));
const ProductEdit = lazy(() => import('./features/produits/edit'));
const PriceList = lazy(() => import('./features/prix/index'));
const PriceCreate = lazy(() => import('./features/prix/create'));
const PriceView = lazy(() => import('./features/prix/view'));
const PriceEdit = lazy(() => import('./features/prix/edit'));
const CatalogPage = lazy(() => import('./features/catalogue/CatalogPage'));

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
        <Route path="/campagnes" element={<DashboardPage permission="campaigns.view"><CampaignList /></DashboardPage>} />
        <Route path="/campagnes/nouvelle" element={<DashboardPage permission="campaigns.create"><CampaignCreate /></DashboardPage>} />
        <Route path="/campagnes/:id" element={<DashboardPage permission="campaigns.view"><CampaignView /></DashboardPage>} />
        <Route path="/campagnes/:id/modifier" element={<DashboardPage permission="campaigns.edit"><CampaignEdit /></DashboardPage>} />
        <Route path="/produits" element={<DashboardPage permission="products.view"><CatalogPage Page={ProductList} /></DashboardPage>} />
        <Route path="/produits/nouveau" element={<DashboardPage permission="products.create"><CatalogPage Page={ProductCreate} /></DashboardPage>} />
        <Route path="/produits/:recordId" element={<DashboardPage permission="products.view"><CatalogPage Page={ProductView} /></DashboardPage>} />
        <Route path="/produits/:recordId/modifier" element={<DashboardPage permission="products.edit"><CatalogPage Page={ProductEdit} /></DashboardPage>} />
        <Route path="/produits/:recordId/remplacer" element={<DashboardPage permission="products.edit"><CatalogPage Page={ProductEdit} replace /></DashboardPage>} />
        <Route path="/prix/:id?" element={<DashboardPage permission="prices.view"><CatalogPage prices Page={PriceList} /></DashboardPage>} />
        <Route path="/prix/:id/nouveau" element={<DashboardPage permission="prices.create"><CatalogPage prices Page={PriceCreate} /></DashboardPage>} />
        <Route path="/prix/:id/produits/:recordId" element={<DashboardPage permission="prices.view"><CatalogPage prices Page={PriceView} /></DashboardPage>} />
        <Route path="/prix/:id/produits/:recordId/modifier" element={<DashboardPage permission="prices.edit"><CatalogPage prices Page={PriceEdit} /></DashboardPage>} />
        <Route path="/prix/:id/produits/:recordId/remplacer" element={<DashboardPage permission="prices.edit"><CatalogPage prices Page={PriceEdit} replace /></DashboardPage>} />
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
