import { useAccess } from '../../features/auth/useAccess';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, Store, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSessionUser } from '../../features/auth/session';
import { useMagasin } from '../../features/administration/magasin-state';

function displayName(value) {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') return displayName(value.nom || value.name || value.libelle || value.label);
  return '';
}

export default function Navbar({ onLogout, isOpen, onMenuToggle }) {
  const can = useAccess();
  const [accountOpen, setAccountOpen] = useState(false);
  const [, refreshUser] = useState(0);
  useEffect(() => {
    const refresh = () => refreshUser(value => value + 1);
    window.addEventListener('agronex:user-updated', refresh);
    return () => window.removeEventListener('agronex:user-updated', refresh);
  }, []);
  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);
  const user = getSessionUser();
  const { profile } = useMagasin();
  const name = displayName(user?.nom || user?.name) || 'Mon compte';
  const role = displayName(user?.role) || 'Non renseigné';
  const magasinName = displayName(profile?.nom) || displayName(user?.magasin) || displayName(user?.warehouse);
  const magasin = magasinName || 'Non affecté';

  useEffect(() => {
    if (!accountOpen) return;
    function closeOutside(event) {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [accountOpen]);
  return <>
    <header className="reference-navbar">
      <div className="reference-navbar-brand"><button type="button" className="reference-menu-toggle" aria-label="Ouvrir le menu" aria-expanded={isOpen} onClick={onMenuToggle}><Menu size={20} aria-hidden="true" /></button>{can("store.view") ? <Link className="reference-magasin-link" to="/magasin/profil">{magasinName || 'Profil du magasin'}</Link> : <span>{magasinName}</span>}</div>
      <div className="reference-navbar-actions">
        <span>Campagne 2026/2027</span>
        <div className="reference-account" ref={accountRef} onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
        }}>
          <button ref={accountButtonRef} type="button" className="reference-account-toggle" aria-expanded={accountOpen} aria-controls="account-dropdown" onClick={() => setAccountOpen(open => !open)}>
            <UserRound size={17} aria-hidden="true" /><span>{name}</span><ChevronDown size={15} aria-hidden="true" />
          </button>
          {accountOpen && <div id="account-dropdown" className="reference-account-dropdown">
            <dl>
              <div><dt>Rôle</dt><dd>{role}</dd></div>
              <div><dt>Magasin</dt><dd>{magasin}</dd></div>
            </dl>
            {can("profile.view") && <Link className="reference-account-link" to="/mon-profil" onClick={() => setAccountOpen(false)}><UserRound size={16} aria-hidden="true" />Mon profil</Link>}
            {can("store.view") && <Link className="reference-account-link" to="/magasin/profil" onClick={() => setAccountOpen(false)}><Store size={16} aria-hidden="true" />Profil du magasin</Link>}
            <button type="button" onClick={() => { setAccountOpen(false); onLogout(); }}><LogOut size={16} aria-hidden="true" />Se déconnecter</button>
          </div>}
        </div>
      </div>
    </header>
    <div className="reference-filters">
      <label>Campagne :<select defaultValue="2026/2027"><option>2026/2027</option><option>2025/2026</option></select></label>
      <label>Produit :<select defaultValue="Tous"><option>Tous</option><option>Café</option><option>Cacao</option></select></label>
    </div>
  </>;
}
