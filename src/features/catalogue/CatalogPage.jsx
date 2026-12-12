import { useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useData } from './api';
import { endpoints } from '../../api/endpoints';
import { useAccess } from '../auth/useAccess';
import '../campagnes/campagnes.css';
import './catalogue.css';

export default function CatalogPage({ prices, Page, replace }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const can = useAccess();
  const [version, refresh] = useState(0);
  const campaigns = useData(prices && can('campaigns.view') ? endpoints.campagnes : null, version, true);
  const { pathname } = useLocation();
  const base = prices ? '/prix/' + id : '/produits';
  const path = prices ? endpoints.campagnes + id + '/prix/' : endpoints.produits;
  const valid = /^\d+$/.test(id);
  return <section className={prices ? "smtp-settings journal-page prix" : "smtp-settings journal-page produits"}>
    <header className="reference-heading"><div>
      <p className="smtp-breadcrumb">Gestion / {prices ? 'Campagnes' : 'Catalogue'}</p>
      <h1>{prices ? 'Prix des campagnes' : 'Produits'}</h1>
      <p>{prices ? 'Définissez le prix au kilogramme pour chaque produit.' : 'Gérez les produits de votre magasin.'}</p>
    </div><button className="journal-button" onClick={() => refresh(version + 1)}><RefreshCw size={16} />Actualiser</button></header>
    {prices && <div className="access-card smtp-field">
      <label htmlFor="campaign">Campagne</label>
      {campaigns.data ? <select id="campaign" value={valid ? id : ''} onChange={e => navigate('/prix/' + e.target.value)}>
        <option value="">Choisir une campagne</option>
        {valid && !campaigns.data.some(c => String(c.id) === id) && <option value={id}>Campagne n° {id}</option>}
        {campaigns.data.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
      </select> : can('campaigns.view') && !campaigns.error ? <p>Chargement…</p> :
        <form className="campagne-actions" onSubmit={e => { e.preventDefault(); navigate('/prix/' + e.target.elements.campaign.value); }}>
          <input key={id} id="campaign" required pattern="[0-9]+" inputMode="numeric" defaultValue={valid ? id : ''} placeholder="Numéro de campagne" />
          <button className="journal-button">Afficher les prix</button>
        </form>}
      {campaigns.error && <p role="alert">{campaigns.error}</p>}
      {campaigns.data?.length === 0 && <p>Aucune campagne disponible.</p>}
      {valid && can('campaigns.view') && <Link className="journal-button campagne-detail-actions" to={'/campagnes/' + id}>Voir la campagne</Link>}
    </div>}
    {(!prices || valid) && <Page replace={replace} key={pathname} base={base} path={path} version={version} />}
  </section>;
}
