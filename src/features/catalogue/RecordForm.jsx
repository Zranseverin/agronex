import { useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useData, message } from './api';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useAccess } from '../auth/useAccess';

export default function RecordForm({ prices, path, base, version, method, Fields }) {
  const { recordId } = useParams();
  const { search, pathname } = useLocation();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const action = confirm ? 'delete' : method;
  const creating = method === 'post';
  const permission = prices ? 'prices.' : 'products.';
  const can = useAccess();
  const editable = can(permission + 'edit');
  const removable = can(permission + 'delete');
  const { data: items = [] } = useData(prices && creating ? path : null, version);
  function finish(saved) {
    const notice = saved === 'delete' ? 'Suppression effectuée.' : 'Enregistrement effectué.';
    navigate(base + (saved === 'delete' ? '' : search), { replace: true, state: saved ? { notice } : null });
  }
  const url = creating ? path : path + encodeURIComponent(recordId) + '/';
  const detail = useData(creating ? null : url, version);
  const products = useData(prices && creating && can('products.view') ? endpoints.produits : null, version, true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const item = detail.data;
  const deleting = action === 'delete';
  const viewing = action === 'view';
  const noun = prices ? 'prix' : 'produit';
  const available = products.data?.filter(p => !items.some(i => String(i.produit_id).toLowerCase() === p.code.toLowerCase()));

  async function submit(event) {
    event.preventDefault();
    if (busy || viewing) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    let body;
    if (!deleting) {
      if (prices) {
        body = { prix_fcfa_kg: Number(values.prix_fcfa_kg) };
        if (action !== 'patch') body.produit_id = creating ? values.produit_id.trim().toLowerCase() : recordId;
        if (creating && !body.produit_id) return setError('Indiquez un produit.');
      } else {
        body = { code: values.code.trim(), libelle: values.libelle.trim() };
        if (!body.code || !body.libelle) return setError('Renseignez le code et le libellé.');
        if (action === 'patch') {
          for (const key of Object.keys(body)) if (body[key] === item[key]) delete body[key];
          if (!Object.keys(body).length) return setError('Aucune modification à enregistrer.');
        }
      }
    }
    setBusy(true);
    setError('');
    try {
      if (deleting) await apiClient.delete(url);
      else await apiClient[action](url, body);
      finish(action);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return <article className="access-card campagne-form">
    <h2>{creating ? (prices ? 'Ajouter un prix' : 'Nouveau produit') : deleting ? 'Supprimer ce ' + noun + ' ?' :
      viewing ? 'Détail du ' + noun : (action === 'put' ? 'Remplacer le ' : 'Modifier le ') + noun}</h2>
    {!creating && !item ? <p role="status">{detail.error || 'Chargement…'}</p> :
      <form onSubmit={submit}>
        <Fields item={item} creating={creating} readOnly={viewing || deleting} available={available} products={products} />
        {error && <p className="smtp-message smtp-error" role="alert">{error}</p>}
        <div className="campagne-actions campagne-detail-actions">
          {viewing ? <>
            {editable && <><button type="button" className="journal-button campagne-primary" onClick={() => navigate(pathname + '/modifier' + search)}>Modifier</button>
              <button type="button" className="journal-button" onClick={() => navigate(pathname + '/remplacer' + search)}>Remplacer</button></>}
            {removable && <button type="button" className="journal-button campagne-danger" onClick={() => setConfirm(true)}>Supprimer</button>}
          </> : <button key="submit" className={'journal-button ' + (deleting ? 'campagne-danger' : 'campagne-primary')} disabled={busy}>
            {busy ? 'En cours…' : deleting ? 'Confirmer la suppression' : action === 'put' ? 'Confirmer le remplacement' : 'Enregistrer'}
          </button>}
        </div>
      </form>}
    <button className="journal-button campagne-detail-actions" disabled={busy} onClick={() => finish()}>{viewing ? 'Retour à la liste' : 'Annuler'}</button>
  </article>;
}
