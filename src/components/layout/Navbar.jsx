import { Menu } from 'lucide-react';

export default function Navbar({ user, userName, isOpen, onMenuToggle }) {
  return <header className="dash-topbar"><div className="dash-topbar-title"><button className="dash-menu-button dash-icon-button" aria-label="Ouvrir le menu" aria-expanded={isOpen} onClick={onMenuToggle}><Menu size={22} /></button><span>Espace de gestion <span className="dash-slash">/</span> <strong>Vue d’ensemble</strong></span></div><div className="dash-account"><span className="dash-avatar">{userName.charAt(0)}</span><span className="dash-account-name"><strong>{userName}</strong><small>{user?.role?.libelle || 'Espace de démonstration'}</small></span></div></header>;
}
