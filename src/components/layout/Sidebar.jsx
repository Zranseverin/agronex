import { useAccess } from '../../features/auth/useAccess';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, ChartNoAxesCombined, ChevronDown, ClipboardList, HandCoins, LayoutDashboard, Leaf, LogIn, LogOut, Package, Scale, Settings, ShieldCheck, SlidersHorizontal, Sprout, Store, Truck, UserPlus, Users, Wallet, X } from 'lucide-react';
import logo from '../../assets/logo-agronex.png';
import './Sidebar.css';

const modules = [
  { permission: 'dashboard.view', label: 'Tableau de bord', icon: LayoutDashboard, target: '#overview' },
  { permission: 'products.view', label: 'Produits', icon: Package, target: '/produits' },
  { permission: 'prices.view', label: 'Prix des campagnes', icon: HandCoins, target: '/prix' },
  { permission: 'campaigns.view', label: 'Campagnes', icon: CalendarDays, target: '/campagnes' },
  { permission: 'planteurs.view', label: 'Planteurs et fournisseurs', icon: Users },
  { permission: 'achats.view', label: 'Achats et pesées', icon: Scale, target: '#purchases' },
  { permission: 'stocks.view', label: 'Stocks et magasins', icon: Package },
  { permission: 'finances.view', label: 'Finances', icon: Wallet, target: '#financing' },
  { permission: 'livraisons.view', label: 'Livraisons et ventes', icon: Truck },
  { permission: 'rapports.view', label: 'Rapports', icon: ChartNoAxesCombined },
  { permission: 'production.view', label: 'Production agricole', icon: Sprout, target: '#production' },
  { permission: 'prix.view', label: 'Prix et financements', icon: HandCoins, target: '#financing' },
];

const administrationItems = [
  { permission: 'journal_audit.view', label: 'Journal d’audit', icon: ClipboardList, target: '/administration/journal-audit' },
  { permission: 'journal_connexions.view', label: 'Journal de connexion', icon: LogIn, target: '/administration/journal-connexions' },
  { permission: 'settings.view', label: 'Configuration', icon: SlidersHorizontal, target: '/administration/configuration' },
  { permission: 'store.edit', label: 'Mise à jour du profil magasin', icon: Store, target: '/administration/magasin' },
  { permission: 'accounts.create', label: 'Création de compte', icon: UserPlus, target: '/administration/comptes/nouveau' },
  { permission: 'roles.view', label: 'Rôles et permissions', icon: ShieldCheck, target: '/administration/roles' },
  { permission: 'permissions.view', label: 'Modules et actions', icon: Settings, target: '/administration/modules-actions' },
];

export default function Sidebar({ isOpen, onClose, onLogout }) {
  'use no memo';
  const can = useAccess();
  const visibleModules = modules.filter(item => can(item.permission));
  const visibleAdministration = administrationItems.filter(item => can(item.permission));
  const { pathname } = useLocation();
  const active = target => target.startsWith('/') ? pathname === target || pathname.startsWith(`${target}/`) : target === '#overview' && pathname === '/dashboard';
  const configurationActive = pathname.startsWith('/administration/');
  const [administrationOpen, setAdministrationOpen] = useState(configurationActive);
  return <>
    {isOpen && <button className="dash-scrim" aria-label="Fermer le menu" onClick={onClose} />}
    <aside className={`dash-sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Navigation principale">
      <Link to="/dashboard#overview" className="dash-brand" onClick={onClose}><img src={logo} alt="AGRONEX" width="280" height="337" /><span>AGRONEX<small>Gestion agricole</small></span></Link>
      <button className="dash-close-menu dash-icon-button" aria-label="Fermer le menu" onClick={onClose}><X size={20} /></button>
      <p className="dash-nav-label">ESPACE DE GESTION</p>
      <nav aria-label="Modules">{visibleModules.map(({ label, icon: Icon, target }) => target ?
        <Link key={label} to={target.startsWith('/') ? target : `/dashboard${target}`} className={`dash-nav-item ${active(target) ? 'active' : ''}`} aria-current={active(target) ? 'page' : undefined} onClick={onClose}><Icon size={19} aria-hidden="true" /><span>{label}</span>{active(target) && <i />}</Link> :
        <button key={label} className="dash-nav-item" disabled title="Module à venir"><Icon size={19} aria-hidden="true" /><span>{label}</span><small>Bientôt</small></button>)}</nav>
      <div className="dash-sidebar-bottom">{visibleAdministration.length > 0 && <><p className="dash-nav-label">CONFIGURATION</p>
        <button type="button" className="dash-nav-item dash-admin-toggle" aria-expanded={administrationOpen} aria-controls="administration-submenu" onClick={() => setAdministrationOpen(open => !open)}>
          <Settings size={19} aria-hidden="true" /><span>Administration</span><ChevronDown size={16} aria-hidden="true" />
        </button>
        <ul id="administration-submenu" className="dash-admin-submenu" hidden={!administrationOpen}>
          {visibleAdministration.map(({ label, icon: Icon, target }) => <li key={label}>
            {target ? <Link to={target} className={`dash-nav-item ${pathname === target ? 'active' : ''}`} aria-current={pathname === target ? 'page' : undefined} onClick={onClose}><Icon size={17} aria-hidden="true" /><span>{label}</span></Link> : <button type="button" className="dash-nav-item" disabled title="Module à venir"><Icon size={17} aria-hidden="true" /><span>{label}</span><small>Bientôt</small></button>}
          </li>)}
        </ul></>}
        <div className="dash-sidebar-note"><Leaf size={22} aria-hidden="true" /><strong>Une agriculture connectée</strong><p>De la récolte à la vente, gardez une longueur d’avance.</p></div>
        <button className="dash-nav-item dash-logout" onClick={onLogout}><LogOut size={18} aria-hidden="true" />Se déconnecter</button>
      </div>
    </aside>
  </>;
}
