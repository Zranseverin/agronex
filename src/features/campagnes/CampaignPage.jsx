import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import { detailPath, errorMessage, statuses } from './campaign';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useAccess } from '../auth/useAccess';
import { journalPageQuery } from '../administration/journals-api';
import '../administration/smtp.css';
import '../administration/roles-permissions.css';
import '../administration/journals.css';
import './campagnes.css';

export function Status({ value }) { return <span className={`journal-result campagne-${Object.hasOwn(statuses, value) ? value : 'unknown'}`}>{statuses[value] || value || 'Non renseigné'}</span>; }

export default function CampaignPage({ mode, busy = false, children }) {
  'use no memo';
  const can = useAccess();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const suffix = query ? `?${query}` : '';
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const path = mode === 'list' ? `${endpoints.campagnes}${suffix}` : detailPath(id);
  const key = `${mode}:${path}:${attempt}`;
  const current = state?.key === key ? state : { loading: true };

  useEffect(() => {
    if (mode === 'create') return;
    const controller = new AbortController();
    async function load() {
      try {
        const data = await apiClient.get(path, { signal: controller.signal });
        let result;
        if (mode === 'list') {
          if (!Array.isArray(data?.results) || !Number.isInteger(data.count) || data.count < 0 || data.results.some(item => item?.id == null || typeof item.code !== 'string')) throw new Error('Invalid campaigns');
          result = { items: data.results, count: data.count, next: journalPageQuery(data.next, endpoints.campagnes), previous: journalPageQuery(data.previous, endpoints.campagnes) };
        } else {
          if (!data || String(data.id) !== id || typeof data.code !== 'string') throw new Error('Invalid campaign');
          result = { campaign: data };
        }
        if (!controller.signal.aborted) setState({ key, ...result });
      } catch (cause) { if (!controller.signal.aborted) setState({ key, error: errorMessage(cause) }); }
    }
    load();
    return () => controller.abort();
  }, [mode, path, key, id]);

  return <section className="smtp-settings journal-page" aria-labelledby="campaign-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Gestion / Campagnes</p><h1 id="campaign-title">{mode === 'create' ? 'Nouvelle campagne' : mode === 'edit' ? 'Modifier la campagne' : 'Campagnes'}</h1><p>Organisez les périodes d’activité et suivez les campagnes de votre magasin.</p></div><div className="campagne-actions">{mode === 'list' && can('campaigns.create') && <Link className="journal-button campagne-primary" to="/campagnes/nouvelle"><Plus size={17} aria-hidden="true" />Nouvelle campagne</Link>}{mode !== 'create' && <button className="journal-button" type="button" disabled={current.loading || busy} onClick={() => setAttempt(value => value + 1)}><RefreshCw size={17} aria-hidden="true" />Actualiser</button>}</div></header>
    {mode !== 'list' && can('campaigns.view') && <Link className="journal-back" to={`/campagnes${suffix}`}>Retour aux campagnes</Link>}
    {!current.loading && location.state?.message && <p className="smtp-message smtp-success" role="status">{location.state.message}</p>}
    {mode === 'create' ? children : current.loading ? <p className="smtp-message" role="status">Chargement des campagnes…</p> :
      current.error ? <div className="smtp-message smtp-error" role="alert"><p>{current.error}</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Réessayer</button></div> :
      children({ current, suffix, setParams, attempt, reload: () => setAttempt(value => value + 1) })}
  </section>;
}
