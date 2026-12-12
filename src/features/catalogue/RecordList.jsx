import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useData } from './api';
import { useAccess } from '../auth/useAccess';
import { journalPageQuery } from '../administration/journals-api';

export default function RecordList({ prices, path, version, base }) {
  const navigate = useNavigate();
  const { search: query, state } = useLocation();
  const notice = state?.notice;
  const [, page] = useSearchParams();
  const can = useAccess();
  const permission = prices ? 'prices.' : 'products.';
  const { data, error } = useData(path + query, version);
  const items = prices ? data : data?.results;
  const identify = item => prices ? item.produit_id : item.id;
  const add = prices ? 'Ajouter un prix' : 'Nouveau produit';
  return <article className="access-card journal-list">
    <div className="journal-list-heading"><h2>{prices ? 'Prix par produit' : 'Produits du magasin'}</h2>
      {items && <span className="access-count">{prices ? items.length : data.count}</span>}
      {items && can(permission + 'create') && <button className="journal-button campagne-primary" onClick={() => navigate(base + '/nouveau' + query)}><Plus size={16} />{add}</button>}
    </div>
    {notice && <p role="status" className="smtp-message smtp-success">{notice}</p>}
    {error ? <p role="alert">{error}</p> : !items ? <p role="status">Chargement…</p> :
      !items.length ? <p className="access-empty">{prices ? 'Aucun prix défini pour cette campagne.' : 'Aucun produit enregistré.'}</p> :
      <div className="journal-table-wrap" tabIndex={0}><table className="journal-table catalog-table">
        <thead><tr><th>{prices ? 'Produit' : 'Code'}</th><th>{prices ? 'FCFA/kg' : 'Libellé'}</th><th>Actions</th></tr></thead>
        <tbody>{items.map(item => <tr key={identify(item)}>
          <td><strong>{prices ? item.produit_id : item.code}</strong></td>
          <td>{prices ? item.prix_fcfa_kg.toLocaleString('fr-FR') : item.libelle}</td>
          <td><button className="journal-button" aria-label={'Consulter ' + (prices ? item.produit_id : item.libelle)}
            onClick={() => navigate(base + (prices ? '/produits/' : '/') + encodeURIComponent(identify(item)) + query)}>Consulter</button></td>
        </tr>)}</tbody>
      </table></div>}
    {!prices && data && <nav className="journal-pagination" aria-label="Pagination des produits">
      <span>{items.length} sur {data.count}</span><div>{['previous', 'next'].map(direction =>
        <button key={direction} className="journal-button" disabled={!data[direction]}
          onClick={() => page(journalPageQuery(data[direction], path))}>{direction === 'next' ? 'Suivant' : 'Précédent'}</button>)}</div>
    </nav>}
  </article>;
}
