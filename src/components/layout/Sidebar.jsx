import { CalendarDays, ChartNoAxesCombined, HandCoins, LayoutDashboard, Leaf, LogOut, Package, Scale, Settings, Sprout, Truck, Users, Wallet, X } from 'lucide-react';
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

export default function Sidebar({ isOpen, onClose, onLogout }) {
  return <>
    {isOpen && <button className="dash-scrim" aria-label="Fermer le menu" onClick={onClose} />}
    <aside className={`dash-sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Navigation principale">
      <a href="#overview" className="dash-brand" onClick={onClose}><img src={logo} alt="AGRONEX" width="280" height="337" /><span>AGRONEX<small>Gestion agricole</small></span></a>
      <button className="dash-close-menu dash-icon-button" aria-label="Fermer le menu" onClick={onClose}><X size={20} /></button>
      <p className="dash-nav-label">ESPACE DE GESTION</p>
      <nav aria-label="Modules">{modules.map(({ label, icon: Icon, target }, index) => target ?
        <a key={label} href={target} className={`dash-nav-item ${index === 0 ? 'active' : ''}`} aria-current={index === 0 ? 'page' : undefined} onClick={onClose}><Icon size={19} aria-hidden="true" /><span>{label}</span>{index === 0 && <i />}</a> :
        <button key={label} className="dash-nav-item" disabled title="Module à venir"><Icon size={19} aria-hidden="true" /><span>{label}</span><small>Bientôt</small></button>)}</nav>
      <div className="dash-sidebar-bottom"><p className="dash-nav-label">CONFIGURATION</p><button className="dash-nav-item" disabled title="Module à venir"><Settings size={19} aria-hidden="true" />Administration<small>Bientôt</small></button>
        <div className="dash-sidebar-note"><Leaf size={22} aria-hidden="true" /><strong>Une agriculture connectée</strong><p>De la récolte à la vente, gardez une longueur d’avance.</p></div>
        <button className="dash-nav-item dash-logout" onClick={onLogout}><LogOut size={18} aria-hidden="true" />Se déconnecter</button>
      </div>
    </aside>
  </>;
}
