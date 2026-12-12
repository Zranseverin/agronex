import { authApi } from '../auth/api/auth.api';
import { getSessionUser, hasFreshLoginPermissions, updateSessionUser } from '../auth/session';
import { getAccessToken } from '../auth/session';
import { useAccess } from '../auth/useAccess';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar';
import Sidebar from '../../components/layout/Sidebar';
import { clearSession } from '../auth/session';
import './dashboard.css';
import SmtpConfiguration from '../administration/SmtpConfiguration';
import { MagasinProvider } from '../administration/MagasinContext';
import MagasinProfile from '../administration/MagasinProfile';
import CreateUser from '../administration/CreateUser';
import RolesPermissions from '../administration/RolesPermissions';
import UserProfile from '../auth/UserProfile';
import ModulesActions from '../administration/ModulesActions';
import Journals from '../administration/Journals';

const metrics = [
  ['Achats du jour', '1 000 000 FCFA', '500 kg de café', 'teal'],
  ['Quantités du jour', '500 kg', 'Café 500 kg · Cacao 0 kg', 'teal'],
  ['Valeur des stocks', '2 400 000 FCFA', '1 200 kg en magasin', 'teal'],
  ['Sommes décaissées', '850 000 FCFA', 'Espèces, banque, Mobile Money', 'blue'],
  ['Dettes fournisseurs', '150 000 FCFA', '1 planteur à régler', 'red'],
  ['Livraisons', '2', '1 en route · 1 réceptionnée', 'purple'],
  ['Marge estimée', '50 000 FCFA', 'Avant frais réels justifiés', 'orange'],
  ['Taux de collecte', '83 %', 'Acheté / récolté (CAC-001)', 'green'],
];
const production = [
  ['Production déclarée', '5 000 kg', 100, 'blue'],
  ['Récoltes cumulées', '4 200 kg', 84, 'teal'],
  ['Achats enregistrés', '3 500 kg', 70, 'orange'],
];
const purchases = [
  ['AC-0004', 'Planteur A', 'Café', '120 kg', '240 000', 'Payé'],
  ['AC-0003', 'Planteur B', 'Café', '180 kg', '360 000', 'Payé'],
  ['AC-0002', 'Planteur C', 'Café', '125 kg', '250 000', 'Payé'],
  ['AC-0001', 'Planteur D', 'Café', '75 kg', '150 000', 'À payer'],
];
const financing = [
  ['Fonds reçus', '1 000 000 FCFA'], ['Fonds dépensés', '850 000 FCFA'],
  ['Solde de caisse', '150 000 FCFA'], ['Quantité achetée', '500 kg'],
  ['Quantité livrée', '300 kg'], ['Quantité non livrée', '200 kg'],
];

export default function DashboardPage({ configuration = false, magasinProfile = false, editMagasin = false, createUser = false, rolesPermissions = false, userProfile = false, modulesActions = false, journal = null, permission = null, children }) {
  'use no memo';
  const can = useAccess();
  useEffect(() => {
    const token = getAccessToken();
    if (!token || userProfile) return;
    let controller;
    async function refreshAccess() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const data = await authApi.me({ signal });
        const user = data?.user ?? data;
        if (signal.aborted || token !== getAccessToken() || !user) return;
        const current = getSessionUser();
        if (current?.id != null && user.id !== current.id) return;
        // Un profil sans liste de droits ne décrit pas les autorisations du rôle.
        if (!Array.isArray(user.permissions) && !Array.isArray(user.role?.permissions)) {
          if (typeof user.is_superuser === 'boolean') updateSessionUser({ is_superuser: user.is_superuser });
          return;
        }
        updateSessionUser({
          role: user.role ?? null,
          permissions: user.permissions ?? [],
          is_superuser: user.is_superuser === true,
        });
      } catch {
        // Conserver la session si le profil est temporairement indisponible.
      }
    }
    if (!hasFreshLoginPermissions()) refreshAccess();
    window.addEventListener('focus', refreshAccess);
    return () => {
      controller?.abort();
      window.removeEventListener('focus', refreshAccess);
    };
  }, [userProfile, modulesActions, rolesPermissions]);
  const requiredPermission = permission || (journal ? (journal === 'audit' ? 'journal_audit.view' : 'journal_connexions.view') : modulesActions ? "permissions.view" : userProfile ? "profile.view" : rolesPermissions ? "roles.view" : createUser ? "accounts.create" : magasinProfile ? (editMagasin ? "store.edit" : "store.view") : configuration ? "settings.view" : null);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  function logout() {
    clearSession();
    navigate('/login', { replace: true });
  }

  if (!getAccessToken()) return <Navigate to="/login" replace />;
  const allowed = requiredPermission ? can(requiredPermission) : ["dashboard.view", "achats.view", "production.view", "finances.view", "prix.view"].some(can);
  if (requiredPermission && !allowed) return <Navigate to="/dashboard" replace />;
  return <MagasinProvider><div className="reference-dashboard">
    <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} onLogout={logout} />
    <div className="reference-workspace">
    <Navbar onLogout={logout} isOpen={menuOpen} onMenuToggle={() => setMenuOpen(value => !value)} />
    <main id="main" className="reference-main">
      {!allowed ? <header className="reference-heading"><h1>Bienvenue</h1></header> : children ? children : journal ? <Journals key={journal} kind={journal} /> : modulesActions ? <ModulesActions /> : userProfile ? <UserProfile /> : rolesPermissions ? <RolesPermissions /> : createUser ? <CreateUser /> : magasinProfile ? <MagasinProfile edit={editMagasin} /> : configuration ? <SmtpConfiguration /> : <>
      {can("dashboard.view") && <><header id="overview" className="reference-heading">
        <div><h1>Tableau de bord</h1><p>Campagne 2026/2027 · données de démonstration, fictives</p></div>
        {can("achats.create") && <button type="button" className="reference-new-purchase">Nouvel achat</button>}
      </header>
      <section aria-label="Indicateurs" className="reference-metrics">
        {metrics.map(([label, value, detail, tone]) => <article key={label} className={`reference-metric tone-${tone}`}>
          <div className="reference-metric-label">{label}</div><div className="reference-metric-value">{value}</div><div className="reference-metric-detail">{detail}</div>
        </article>)}
      </section></>}
      <div className="reference-row reference-production-row">
        {can("production.view") && <section id="production" className="reference-panel reference-production">
          <h2>Production — champ CAC-001</h2><p>Déclaré, récolté et acheté restent séparés</p>
          {production.map(([label, value, percent, tone]) => <div className="reference-production-item" key={label}>
            <div className="reference-production-label"><span>{label}</span><strong>{value}</strong></div>
            <div className="reference-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={5000} aria-valuenow={percent * 50}><div className={`tone-${tone}`} style={{ width: `${percent}%` }} /></div>
          </div>)}
        </section>}
        {can("dashboard.view") && <section className="reference-panel reference-alerts">
          <h2>Alertes</h2><ul>
            <li><strong className="reference-danger">Impayé</strong><br />150 000 FCFA restent à régler à un planteur</li>
            <li><strong className="reference-warning">Écart de suivi</strong><br />CAC-001 : 800 kg entre déclaré et récolté</li>
            <li><strong className="reference-warning">Fonds à justifier</strong><br />Solde de caisse d’un acheteur terrain à rapprocher</li>
          </ul>
        </section>}
      </div>
      <div className="reference-row reference-purchases-row">
        {can("achats.view") && <section id="purchases" className="reference-panel reference-purchases">
          <h2>Derniers achats</h2><div className="reference-table-wrap" tabIndex={0} role="region" aria-label="Tableau des derniers achats"><table>
            <thead><tr>{['Reçu', 'Fournisseur', 'Produit', 'Poids net', 'Montant (FCFA)', 'Statut'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{purchases.map(row => <tr key={row[0]}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
          </table></div>
        </section>}
        {(can("finances.view") || can("prix.view")) && <section id="financing" className="reference-panel reference-financing">
          <h2>Financement terrain</h2>
          {financing.map(([label, value]) => <div className="reference-financing-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}
        </section>}
      </div>
      </>}
    </main>
    </div>
  </div></MagasinProvider>;
}
