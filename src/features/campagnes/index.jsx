import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import CampaignPage, { Status } from './CampaignPage';
import { date } from './campaign';

export default function CampaignList() {
  return <CampaignPage mode="list">
    {({ current, suffix, setParams }) => <div className="access-card journal-list"><div className="journal-list-heading"><CalendarDays size={22} aria-hidden="true" /><h2>Campagnes du magasin</h2><span className="access-count">{current.count} campagne{current.count !== 1 ? 's' : ''}</span></div>
      {!current.items.length ? <p className="access-empty">Aucune campagne disponible.</p> : <div className="journal-table-wrap" tabIndex={0} role="region" aria-label="Liste des campagnes"><table className="journal-table"><thead><tr>{['Code', 'Début', 'Fin', 'Statut', 'Actions'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{current.items.map(item => <tr key={item.id}><td><strong>{item.code}</strong></td><td>{date(item.date_debut)}</td><td>{date(item.date_fin)}</td><td><Status value={item.statut} /></td><td><Link className="journal-button" to={`/campagnes/${item.id}${suffix}`} aria-label={`Consulter la campagne ${item.code}`}>Consulter</Link></td></tr>)}</tbody></table></div>}
      <nav className="journal-pagination" aria-label="Pagination des campagnes"><span>{current.items.length} affichée{current.items.length !== 1 ? 's' : ''} sur {current.count}</span><div><button className="journal-button" type="button" disabled={current.previous == null} onClick={() => setParams(current.previous)}>Précédent</button><button className="journal-button" type="button" disabled={current.next == null} onClick={() => setParams(current.next)}>Suivant</button></div></nav>
    </div>}
  </CampaignPage>;
}
