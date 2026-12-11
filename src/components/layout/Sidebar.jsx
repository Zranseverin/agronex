import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, ChartNoAxesCombined, ChevronDown, HandCoins, LayoutDashboard, Leaf, LogOut, Package, Scale, Settings, ShieldCheck, SlidersHorizontal, Sprout, Store, Truck, UserPlus, Users, Wallet, X } from 'lucide-react';
import logo from '../../assets/logo-agronex.png';
import './Sidebar.css';

const modules = [
  { label: 'Tableau de bord', icon: LayoutDashboard, target: '#overview' },
  { label: 'Campagnes', icon: CalendarDays },
  { label: 'Planteurs et fournisseurs', icon: Users },
  { label: 'Achats et pesées', icon: Scale, target: '#purchases' },
  { label: 'Stocks et magasins', icon: Package },
  { label: 'Finances', icon: Wallet, target: '#financing' },
  { label: 'Livraisons et ventes', icon: Truck },
  { label: 'Rapports', icon: ChartNoAxesCombined },
  { label: 'Production agricole', icon: Sprout, target: '#production' },
  { label: 'Prix et financements', icon: HandCoins, target: '#financing' },
];

const administrationItems = [
  { label: 'Configuration', icon: SlidersHorizontal, target: '/administration/configuration' },
  { label: 'Mise à jour du profil magasin', icon: Store, target: '/administration/magasin' },
  { label: 'Création de compte', icon: UserPlus, target: '/administration/comptes/nouveau' },
  { label: 'Rôles et permissions', icon: ShieldCheck, target: '/administration/roles' },
  { label: 'Modules et actions', icon: Settings, target: '/administration/modules-actions' },
];

export default function Sidebar({ isOpen, onClose, onLogout }) {
  const { pathname } = useLocation();
  const configurationActive = pathname.startsWith('/administration/');
  const [administrationOpen, setAdministrationOpen] = useState(configurationActive);
  return <>
    {isOpen && <button className="dash-scrim" aria-label="Fermer le menu" onClick={onClose} />}
    <aside className={`dash-sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Navigation principale">
      <Link to="/dashboard#overview" className="dash-brand" onClick={onClose}><img src={logo} alt="AGRONEX" width="280" height="337" /><span>AGRONEX<small>Gestion agricole</small></span></Link>
      <button className="dash-close-menu dash-icon-button" aria-label="Fermer le menu" onClick={onClose}><X size={20} /></button>
      <p className="dash-nav-label">ESPACE DE GESTION</p>
      <nav aria-label="Modules">{modules.map(({ label, icon: Icon, target }, index) => target ?
        <Link key={label} to={`/dashboard${target}`} className={`dash-nav-item ${index === 0 && !configurationActive ? 'active' : ''}`} aria-current={index === 0 && !configurationActive ? 'page' : undefined} onClick={onClose}><Icon size={19} aria-hidden="true" /><span>{label}</span>{index === 0 && !configurationActive && <i />}</Link> :
        <button key={label} className="dash-nav-item" disabled title="Module à venir"><Icon size={19} aria-hidden="true" /><span>{label}</span><small>Bientôt</small></button>)}</nav>
      <div className="dash-sidebar-bottom"><p className="dash-nav-label">CONFIGURATION</p>
        <button type="button" className="dash-nav-item dash-admin-toggle" aria-expanded={administrationOpen} aria-controls="administration-submenu" onClick={() => setAdministrationOpen(open => !open)}>
          <Settings size={19} aria-hidden="true" /><span>Administration</span><ChevronDown size={16} aria-hidden="true" />
        </button>
        <ul id="administration-submenu" className="dash-admin-submenu" hidden={!administrationOpen}>
          {administrationItems.map(({ label, icon: Icon, target }) => <li key={label}>
            {target ? <Link to={target} className={`dash-nav-item ${pathname === target ? 'active' : ''}`} aria-current={pathname === target ? 'page' : undefined} onClick={onClose}><Icon size={17} aria-hidden="true" /><span>{label}</span></Link> : <button type="button" className="dash-nav-item" disabled title="Module à venir"><Icon size={17} aria-hidden="true" /><span>{label}</span><small>Bientôt</small></button>}
          </li>)}
        </ul>
        <div className="dash-sidebar-note"><Leaf size={22} aria-hidden="true" /><strong>Une agriculture connectée</strong><p>De la récolte à la vente, gardez une longueur d’avance.</p></div>
        <button className="dash-nav-item dash-logout" onClick={onLogout}><LogOut size={18} aria-hidden="true" />Se déconnecter</button>
      </div>
    </aside>
  </>;
}
