import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Banknote, CalendarDays, ChartNoAxesCombined, ChevronDown, CircleAlert, Coffee, CreditCard, Package, Plus, Scale, ShieldCheck, ShoppingBag, Truck, Wallet, Wheat, X } from 'lucide-react';
import Sidebar from '../../components/layout/Sidebar';
import Navbar from '../../components/layout/Navbar';
import { clearSession, getSessionUser } from '../auth/session';
import './dashboard.css';

const initialPurchases = [
  { receipt: 'AC-0004', supplier: 'Planteur A', product: 'Café', weight: 120, amount: 240000, paid: true },
  { receipt: 'AC-0003', supplier: 'Planteur B', product: 'Café', weight: 180, amount: 360000, paid: true },
  { receipt: 'AC-0002', supplier: 'Planteur C', product: 'Café', weight: 125, amount: 250000, paid: true },
  { receipt: 'AC-0001', supplier: 'Planteur D', product: 'Café', weight: 75, amount: 150000, paid: false },
];
const number = value => new Intl.NumberFormat('fr-FR').format(value);

function Metric({ label, value, unit, detail, icon: Icon, tone = 'purple' }) {
  return <article className={`dash-metric tone-${tone}`}>
    <div className="dash-metric-top"><span>{label}</span><span className="dash-icon"><Icon size={19} aria-hidden="true" /></span></div>
    <p className="dash-metric-value">{value} {unit && <span>{unit}</span>}</p>
    <p className="dash-metric-detail">{detail}</p>
  </article>;
}

export default function DashboardPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [campaign, setCampaign] = useState('2026/2027');
  const [product, setProduct] = useState('Tous les produits');
  const [purchases, setPurchases] = useState(initialPurchases);
  const [notice, setNotice] = useState('');
  const [user] = useState(getSessionUser);
  const dialog = useRef(null);
  const navigate = useNavigate();
  const currentCampaign = campaign === '2026/2027';
  const rows = currentCampaign ? purchases.filter(row => product === 'Tous les produits' || row.product === product) : [];
  const sum = key => rows.reduce((total, row) => total + row[key], 0);
  const debt = rows.filter(row => !row.paid).reduce((total, row) => total + row.amount, 0);
  const showCoffee = currentCampaign && product !== 'Cacao';
  const showProduction = currentCampaign && product !== 'Café';
  const userName = [user?.prenoms, user?.nom].filter(Boolean).join(' ') || 'Administrateur';

  function logout() {
    clearSession();
    navigate('/login', { replace: true });
  }

  function addPurchase(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const weight = Number(data.get('weight'));
    const price = Number(data.get('price'));
    if (!Number.isFinite(weight * price) || weight <= 0 || price <= 0 || !String(data.get('supplier')).trim()) return;
    setPurchases(previous => [{
      receipt: `AC-${String(previous.length + 1).padStart(4, '0')}`,
      supplier: String(data.get('supplier')).trim(), product: data.get('product'),
      weight, amount: weight * price, paid: data.get('paid') === 'on',
    }, ...previous]);
    setCampaign('2026/2027');
    setProduct('Tous les produits');
    setNotice('Achat de démonstration ajouté. Il sera effacé au rechargement de la page.');
    dialog.current.close();
    event.currentTarget.reset();
  }

  return <div className="dashboard">
    <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} onLogout={logout} />

    <div className="dash-workspace">
      <Navbar user={user} userName={userName} isOpen={menuOpen} onMenuToggle={() => setMenuOpen(value => !value)} />

      <main id="main" className="dash-main">
        <section id="overview" className="dash-heading"><div><div className="dash-eyebrow"><span />CAFÉ & CACAO</div><h1>Tableau de bord</h1><p>Une vue claire sur votre activité, du champ au magasin.</p></div><button className="dash-primary" onClick={() => dialog.current.showModal()}><Plus size={18} aria-hidden="true" />Nouvel achat</button></section>

        <section className="dash-filterbar" aria-label="Filtres du tableau de bord"><div className="dash-filters"><label><CalendarDays size={17} aria-hidden="true" /><span className="sr-only">Campagne</span><select value={campaign} onChange={event => setCampaign(event.target.value)}><option>2026/2027</option><option>2025/2026</option></select><ChevronDown size={14} aria-hidden="true" /></label><span className="dash-filter-divider" /><label><Coffee size={17} aria-hidden="true" /><span className="sr-only">Produit</span><select value={product} onChange={event => setProduct(event.target.value)}><option>Tous les produits</option><option>Café</option><option>Cacao</option></select><ChevronDown size={14} aria-hidden="true" /></label></div><span className="dash-demo"><span />Données de démonstration</span></section>
        {notice && <div role="status" className="dash-notice">{notice}<button aria-label="Masquer le message" className="dash-icon-button" onClick={() => setNotice('')}><X size={16} /></button></div>}
        {!currentCampaign && <p className="dash-empty-period" role="status">Aucune donnée de démonstration pour la campagne {campaign}.</p>}

        <section className="dash-metrics" aria-label="Indicateurs">
          <Metric label="Achats du jour" value={number(sum('amount'))} unit="FCFA" detail={`${number(sum('weight'))} kg achetés aujourd’hui`} icon={ShoppingBag} />
          <Metric label="Quantités du jour" value={number(sum('weight'))} unit="kg" detail={`Café ${number(rows.filter(row => row.product === 'Café').reduce((total, row) => total + row.weight, 0))} kg · Cacao ${number(rows.filter(row => row.product === 'Cacao').reduce((total, row) => total + row.weight, 0))} kg`} icon={Scale} />
          <Metric label="Valeur des stocks" value={number(showCoffee ? 2400000 : 0)} unit="FCFA" detail={`${number(showCoffee ? 1200 : 0)} kg en magasin`} icon={Package} />
          <Metric label="Sommes décaissées" value={number(sum('amount') - debt)} unit="FCFA" detail="Espèces, banque et Mobile Money" icon={Wallet} />
          <Metric label="Dettes fournisseurs" value={number(debt)} unit="FCFA" detail={`${rows.filter(row => !row.paid).length} fournisseur(s) à régler`} icon={CreditCard} tone="red" />
          <Metric label="Livraisons" value={showCoffee ? '2' : '0'} detail={showCoffee ? '1 en route · 1 réceptionnée' : 'Aucune livraison'} icon={Truck} />
          <Metric label="Marge estimée" value={number(showCoffee ? 50000 : 0)} unit="FCFA" detail="Avant frais réels justifiés" icon={ChartNoAxesCombined} tone="orange" />
          <Metric label="Taux de collecte" value={showProduction ? '83' : '—'} unit={showProduction ? '%' : ''} detail="Acheté / récolté · champ CAC-001" icon={Wheat} tone="orange" />
        </section>

        <div className="dash-content-grid">
          <section id="production" className="dash-panel dash-production"><div className="dash-panel-heading"><div><h2>Suivi de la production</h2><p>Du potentiel déclaré à la collecte réelle</p></div><span className="dash-tag">Champ CAC-001</span></div>
            {showProduction ? <><div className="dash-progress-list">{[{ label: 'Production déclarée', value: 5000, percent: 100, tone: 'declared' }, { label: 'Récoltes cumulées', value: 4200, percent: 84, tone: 'harvested' }, { label: 'Achats enregistrés', value: 3500, percent: 70, tone: 'purchased' }].map(item => <div key={item.label} className="dash-progress-item"><div><span><i className={`dash-dot ${item.tone}`} />{item.label}</span><strong>{number(item.value)} <small>kg</small></strong></div><div className="dash-progress-track" role="progressbar" aria-label={item.label} aria-valuemin={0} aria-valuemax={5000} aria-valuenow={item.value}><span className={item.tone} style={{ width: `${item.percent}%` }} /></div></div>)}</div><div className="dash-production-foot"><span><i />Objectif de production</span><strong>5 000 kg</strong></div></> : <p className="dash-empty">Aucune production de démonstration pour ces filtres.</p>}
          </section>

          <section className="dash-panel dash-alerts"><div className="dash-panel-heading"><div><h2>Points d’attention</h2><p>Les éléments à suivre en priorité</p></div><span className="dash-count">{currentCampaign ? Number(debt > 0) + Number(showProduction) + Number(showCoffee) : 0}</span></div>
            <ul>{debt > 0 && <li><span className="dash-alert-icon red"><CircleAlert size={19} aria-hidden="true" /></span><div><strong>Paiement en attente</strong><p>{number(debt)} FCFA restent à régler aux fournisseurs.</p></div></li>}{showProduction && <li><span className="dash-alert-icon orange"><ChartNoAxesCombined size={19} aria-hidden="true" /></span><div><strong>Écart de suivi</strong><p>CAC-001 : 800 kg entre déclaré et récolté.</p></div></li>}{showCoffee && <li><span className="dash-alert-icon orange"><Banknote size={19} aria-hidden="true" /></span><div><strong>Fonds à justifier</strong><p>Le solde de caisse terrain reste à rapprocher.</p></div></li>}</ul>{!currentCampaign && <p className="dash-empty">Aucune alerte pour cette campagne.</p>}
          </section>

          <section id="purchases" className="dash-panel dash-purchases"><div className="dash-panel-heading"><div><h2>Derniers achats</h2><p>Les dernières opérations de la campagne</p></div><span className="dash-tag">{rows.length} achats</span></div><div className="dash-table-wrap" tabIndex={0} role="region" aria-label="Tableau des derniers achats"><table><thead><tr>{['Reçu', 'Fournisseur', 'Produit', 'Poids net', 'Montant (FCFA)', 'Statut'].map(title => <th key={title} scope="col">{title}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.receipt}><td className="dash-receipt">{row.receipt}</td><td>{row.supplier}</td><td><span className="dash-product"><Coffee size={14} aria-hidden="true" />{row.product}</span></td><td>{number(row.weight)} kg</td><td className="dash-money">{number(row.amount)}</td><td><span className={`dash-status ${row.paid ? 'paid' : 'unpaid'}`}><i />{row.paid ? 'Payé' : 'À payer'}</span></td></tr>)}</tbody></table>{rows.length === 0 && <p className="dash-empty">Aucun achat pour ces filtres.</p>}</div><div className="dash-table-footer"><span>Total des achats affichés</span><strong>{number(sum('amount'))} FCFA</strong></div></section>

          <section id="financing" className="dash-panel dash-financing"><div className="dash-panel-heading"><div><h2>Financement terrain</h2><p>Situation globale de la campagne</p></div><span className="dash-icon"><Wallet size={19} aria-hidden="true" /></span></div><div className="dash-balance"><span>Solde de caisse</span><strong>{number(currentCampaign ? 150000 : 0)} <small>FCFA</small></strong><span className="dash-balance-note">À rapprocher avec les justificatifs</span></div><div className="dash-fund-row"><span><ArrowDownLeft size={16} aria-hidden="true" />Fonds reçus</span><strong>{number(currentCampaign ? 1000000 : 0)} FCFA</strong></div><div className="dash-fund-row"><span><ArrowUpRight size={16} aria-hidden="true" />Fonds dépensés</span><strong>{number(currentCampaign ? 850000 : 0)} FCFA</strong></div><div className="dash-quantities">{[['Achetée', 500], ['Livrée', 300], ['Non livrée', 200]].map(([label, value]) => <div key={label}><strong>{number(currentCampaign ? value : 0)} <small>kg</small></strong><span>{label}</span></div>)}</div><p className="dash-financing-note">Tous produits · hors achats ajoutés en démonstration</p></section>
        </div>
        <footer className="dash-footer"><span>AGRONEX · Cultivons la confiance.</span><span><ShieldCheck size={14} aria-hidden="true" />Espace de gestion agricole</span></footer>
      </main>
    </div>

    <dialog ref={dialog} className="dash-dialog" aria-labelledby="purchase-title"><div className="dash-panel-heading"><div><h2 id="purchase-title">Nouvel achat</h2><p>Simulation locale · aucune transmission au serveur</p></div><button className="dash-icon-button" onClick={() => dialog.current.close()} aria-label="Fermer"><X size={22} /></button></div><form onSubmit={addPurchase} className="dash-purchase-form"><label>Fournisseur<input name="supplier" required maxLength={80} placeholder="Nom du planteur ou fournisseur" /></label><label>Produit<select name="product"><option>Café</option><option>Cacao</option></select></label><div className="dash-form-grid"><label>Poids net (kg)<input name="weight" type="number" min="0.01" max="1000000" step="0.01" required /></label><label>Prix au kg (FCFA)<input name="price" type="number" min="1" max="1000000" step="1" required /></label></div><label className="dash-checkbox"><input name="paid" type="checkbox" defaultChecked />Achat payé</label><button className="dash-primary" type="submit"><Plus size={18} aria-hidden="true" />Ajouter à la démonstration</button></form></dialog>
  </div>;
}
