import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAccess } from '../auth/useAccess';
import CampaignPage, { Status } from './CampaignPage';
import { date, detailPath, errorMessage } from './campaign';

export default function CampaignView() {
  const can = useAccess();
  const { id } = useParams();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function act(reload) {
    if (busy || !can(confirm === 'delete' ? 'campaigns.delete' : 'campaigns.edit')) return;
    setBusy(true); setError('');
    try {
      if (confirm === 'delete') {
        await apiClient.delete(detailPath(id));
        navigate('/campagnes', { replace: true, state: { message: 'Campagne supprimée.' } });
      } else {
        await apiClient.patch(detailPath(id), { statut: 'cloturee' });
        reload();
      }
      setConfirm(null);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }

  return <CampaignPage mode="detail" busy={busy}>
    {({ current, suffix, reload }) => <article className="access-card">
      <div className="journal-list-heading"><CalendarDays size={22} aria-hidden="true" /><h2>{current.campaign.code}</h2><Status value={current.campaign.statut} /></div>
      <dl className="journal-fields">{[['Date de début', date(current.campaign.date_debut)], ['Date de fin', date(current.campaign.date_fin)], ['Magasin', current.campaign.magasin_id], ['Créée le', current.campaign.created_at ? new Date(current.campaign.created_at).toLocaleString('fr-FR') : 'Non renseignée']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Non renseigné'}</dd></div>)}</dl>
      <div className="campagne-actions campagne-detail-actions">{can('prices.view') && <Link className="journal-button campagne-primary" to={`/prix/${id}`}>Prix de la campagne</Link>}{can('campaigns.edit') && <Link className="journal-button" to={`/campagnes/${id}/modifier${suffix}`}>Modifier la campagne</Link>}{can('campaigns.edit') && current.campaign.statut !== 'cloturee' && <button className="journal-button" type="button" disabled={busy} onClick={() => { setConfirm('close'); setError(''); }}>Terminer la campagne</button>}{can('campaigns.delete') && <button className="journal-button campagne-danger" type="button" disabled={busy} onClick={() => { setConfirm('delete'); setError(''); }}>Supprimer la campagne</button>}</div>
      {confirm && <section className="smtp-message" role="region" aria-labelledby="campaign-confirm"><h3 id="campaign-confirm">{confirm === 'delete' ? 'Supprimer cette campagne ?' : 'Terminer cette campagne ?'}</h3><p>{confirm === 'delete' ? 'La campagne sera retirée des campagnes disponibles.' : 'Son statut passera à « Terminée ».'}</p>{error && <p role="alert">{error}</p>}<div className="campagne-actions"><button className="journal-button" type="button" disabled={busy} onClick={() => setConfirm(null)}>Annuler</button><button className="journal-button" type="button" disabled={busy} onClick={() => act(reload)}>{busy ? 'Enregistrement…' : 'Confirmer'}</button></div></section>}
    </article>}
  </CampaignPage>;
}
