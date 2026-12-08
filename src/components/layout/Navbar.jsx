import { Menu } from 'lucide-react';

export default function Navbar({ onLogout, isOpen, onMenuToggle }) {
  return <>
    <header className="reference-navbar">
      <div className="reference-navbar-brand"><button type="button" className="reference-menu-toggle" aria-label="Ouvrir le menu" aria-expanded={isOpen} onClick={onMenuToggle}><Menu size={20} aria-hidden="true" /></button>AGROGEST — Café &amp; Cacao</div>
      <div className="reference-navbar-actions"><span>Campagne 2026/2027</span><button type="button" onClick={onLogout}>Se déconnecter</button></div>
    </header>
    <div className="reference-filters">
      <label>Campagne :<select defaultValue="2026/2027"><option>2026/2027</option><option>2025/2026</option></select></label>
      <label>Produit :<select defaultValue="Tous"><option>Tous</option><option>Café</option><option>Cacao</option></select></label>
    </div>
  </>;
}
