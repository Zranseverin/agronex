import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CalendarDays, Plus, RefreshCw } from 'lucide-react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useAccess } from '../auth/useAccess';
import { userFieldErrors } from '../administration/user-errors';
import { journalPageQuery } from '../administration/journals-api';
import '../administration/smtp.css';
import '../administration/roles-permissions.css';
import '../administration/journals.css';
import './campagnes.css';

const statuses = { preparation: 'Préparation', en_cours: 'En cours', terminee: 'Terminée' };
const fields = ['code', 'date_debut', 'date_fin', 'statut'];
const defaults = { code: '', date_debut: '', date_fin: '', statut: 'preparation' };
const detailPath = id => `${endpoints.campagnes}${encodeURIComponent(id)}/`;
const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.split('-').reverse().join('/') : 'Non renseignée';

function errorMessage(error) {
  const status = error.response?.status;
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  if (status === 403) return 'Cette opération n’est pas disponible avec vos permissions actuelles.';
  if (status === 404) return 'Cette campagne est introuvable.';
  const data = error.response?.data;
  return typeof data?.detail === 'string' ? data.detail : typeof data?.message === 'string' ? data.message : 'Impossible de charger ou d’enregistrer la campagne. Réessayez.';
}

function Status({ value }) { return <span className={`journal-result campagne-${Object.hasOwn(statuses, value) ? value : 'unknown'}`}>{statuses[value] || value || 'Non renseigné'}</span>; }

export default function Campagnes({ mode = 'list' }) {
  'use no memo';
  const can = useAccess();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const suffix = query ? `?${query}` : '';
  const navigate = useNavigate();
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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

  async function act() {
    if (busy || !can(confirm === 'delete' ? 'campagnes.delete' : 'campagnes.close')) return;
    setBusy(true); setError('');
    try {
      if (confirm === 'delete') {
        await apiClient.delete(detailPath(id));
        navigate('/campagnes', { replace: true, state: { message: 'Campagne supprimée.' } });
      } else {
        await apiClient.patch(detailPath(id), { statut: 'terminee' });
        setAttempt(value => value + 1);
      }
      setConfirm(null);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }

  return <section className="smtp-settings journal-page" aria-labelledby="campaign-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Gestion / Campagnes</p><h1 id="campaign-title">{mode === 'create' ? 'Nouvelle campagne' : mode === 'edit' ? 'Modifier la campagne' : 'Campagnes'}</h1><p>Organisez les périodes d’activité et suivez les campagnes de votre magasin.</p></div><div className="campagne-actions">{mode === 'list' && can('campagnes.create') && <Link className="journal-button campagne-primary" to="/campagnes/nouvelle"><Plus size={17} aria-hidden="true" />Nouvelle campagne</Link>}{mode !== 'create' && <button className="journal-button" type="button" disabled={current.loading || busy} onClick={() => setAttempt(value => value + 1)}><RefreshCw size={17} aria-hidden="true" />Actualiser</button>}</div></header>
    {mode !== 'list' && can('campagnes.view') && <Link className="journal-back" to={`/campagnes${suffix}`}>Retour aux campagnes</Link>}
    {location.state?.message && <p className="smtp-message smtp-success" role="status">{location.state.message}</p>}
    {mode === 'create' ? <CampaignForm key="new" /> : current.loading ? <p className="smtp-message" role="status">Chargement des campagnes…</p> : current.error ? <div className="smtp-message smtp-error" role="alert"><p>{current.error}</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Réessayer</button></div> : mode === 'edit' ? <CampaignForm key={`${id}:${attempt}`} campaign={current.campaign} suffix={suffix} /> : mode === 'detail' ? <article className="access-card">
      <div className="journal-list-heading"><CalendarDays size={22} aria-hidden="true" /><h2>{current.campaign.code}</h2><Status value={current.campaign.statut} /></div>
      <dl className="journal-fields">{[['Date de début', date(current.campaign.date_debut)], ['Date de fin', date(current.campaign.date_fin)], ['Magasin', current.campaign.magasin_id], ['Créée le', current.campaign.created_at ? new Date(current.campaign.created_at).toLocaleString('fr-FR') : 'Non renseignée']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Non renseigné'}</dd></div>)}</dl>
      <div className="campagne-actions campagne-detail-actions">{can('campagnes.edit') && <Link className="journal-button" to={`/campagnes/${id}/modifier${suffix}`}>Modifier la campagne</Link>}{can('campagnes.close') && current.campaign.statut !== 'terminee' && <button className="journal-button" type="button" disabled={busy} onClick={() => { setConfirm('close'); setError(''); }}>Terminer la campagne</button>}{can('campagnes.delete') && <button className="journal-button campagne-danger" type="button" disabled={busy} onClick={() => { setConfirm('delete'); setError(''); }}>Supprimer la campagne</button>}</div>
      {confirm && <section className="smtp-message" role="region" aria-labelledby="campaign-confirm"><h3 id="campaign-confirm">{confirm === 'delete' ? 'Supprimer cette campagne ?' : 'Terminer cette campagne ?'}</h3><p>{confirm === 'delete' ? 'La campagne sera retirée des campagnes disponibles.' : 'Son statut passera à « Terminée ».'}</p>{error && <p role="alert">{error}</p>}<div className="campagne-actions"><button className="journal-button" type="button" disabled={busy} onClick={() => setConfirm(null)}>Annuler</button><button className="journal-button" type="button" disabled={busy} onClick={act}>{busy ? 'Enregistrement…' : 'Confirmer'}</button></div></section>}
    </article> : <div className="access-card journal-list"><div className="journal-list-heading"><CalendarDays size={22} aria-hidden="true" /><h2>Campagnes du magasin</h2><span className="access-count">{current.count} campagne{current.count !== 1 ? 's' : ''}</span></div>
      {!current.items.length ? <p className="access-empty">Aucune campagne disponible.</p> : <div className="journal-table-wrap" tabIndex={0} role="region" aria-label="Liste des campagnes"><table className="journal-table"><thead><tr>{['Code', 'Début', 'Fin', 'Statut', 'Actions'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{current.items.map(item => <tr key={item.id}><td><strong>{item.code}</strong></td><td>{date(item.date_debut)}</td><td>{date(item.date_fin)}</td><td><Status value={item.statut} /></td><td><Link className="journal-button" to={`/campagnes/${item.id}${suffix}`} aria-label={`Consulter la campagne ${item.code}`}>Consulter</Link></td></tr>)}</tbody></table></div>}
      <nav className="journal-pagination" aria-label="Pagination des campagnes"><span>{current.items.length} affichée{current.items.length !== 1 ? 's' : ''} sur {current.count}</span><div><button className="journal-button" type="button" disabled={current.previous == null} onClick={() => setParams(current.previous)}>Précédent</button><button className="journal-button" type="button" disabled={current.next == null} onClick={() => setParams(current.next)}>Suivant</button></div></nav>
    </div>}
  </section>;
}

function CampaignForm({ campaign, suffix = '' }) {
  'use no memo';
  const can = useAccess();
  const navigate = useNavigate();
  const [error, setErrorMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const original = campaign ? Object.fromEntries(fields.map(key => [key, campaign[key] ?? defaults[key]])) : defaults;
  const { register, handleSubmit, setError, getValues, reset, formState: { errors, isSubmitting, isDirty } } = useForm({ defaultValues: original });

  async function save(values) {
    if (!can(campaign ? 'campagnes.edit' : 'campagnes.create')) return;
    if (values.statut === 'terminee' && original.statut !== 'terminee' && !can('campagnes.close')) return;
    setErrorMessage(''); setSaved(false);
    const payload = { ...values, code: values.code.trim() };
    try {
      const data = campaign ? await apiClient.patch(detailPath(campaign.id), payload) : await apiClient.post(endpoints.campagnes, payload);
      if (!data || data.id == null || typeof data.code !== 'string') throw new Error('Invalid saved campaign');
      if (can('campagnes.view')) navigate(`/campagnes/${data.id}${suffix}`, { replace: true, state: { message: campaign ? 'Campagne enregistrée.' : 'Campagne créée.' } });
      else { reset(payload); setSaved(true); }
    } catch (cause) {
      const fieldErrors = userFieldErrors(cause, fields);
      Object.entries(fieldErrors).forEach(([key, message], index) => setError(key, { type: 'server', message }, { shouldFocus: index === 0 }));
      setErrorMessage(Object.keys(fieldErrors).length ? 'Vérifiez les champs indiqués.' : errorMessage(cause));
    }
  }

  return <form className="smtp-form campagne-form" onSubmit={handleSubmit(save)} noValidate>
    <h2>{campaign ? campaign.code : 'Informations de la campagne'}</h2>
    {error && <p className="smtp-message smtp-error" role="alert">{error}</p>}{saved && <p className="smtp-message smtp-success" role="status">Campagne enregistrée.</p>}
    <fieldset disabled={isSubmitting}><legend className="sr-only">Informations de la campagne</legend><div className="smtp-grid">
      <div className="smtp-field"><label htmlFor="campaign-code">Code *</label><input id="campaign-code" placeholder="Ex. : 2026/2027" autoComplete="off" required aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'campaign-code-error' : undefined} {...register('code', { required: 'Renseignez le code.', validate: value => Boolean(value.trim()) || 'Renseignez le code.' })} />{errors.code && <p id="campaign-code-error" className="smtp-field-error" role="alert">{errors.code.message}</p>}</div>
      <div className="smtp-field"><label htmlFor="campaign-status">Statut *</label><select id="campaign-status" required aria-invalid={Boolean(errors.statut)} aria-describedby={errors.statut ? 'campaign-status-error' : undefined} {...register('statut', { required: 'Choisissez le statut.' })}>{Object.entries(statuses).filter(([key]) => key !== 'terminee' || can('campagnes.close') || original.statut === key).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select>{errors.statut && <p id="campaign-status-error" className="smtp-field-error" role="alert">{errors.statut.message}</p>}</div>
      {[['date_debut', 'Date de début'], ['date_fin', 'Date de fin']].map(([key, label]) => <div className="smtp-field" key={key}><label htmlFor={`campaign-${key}`}>{label} *</label><input id={`campaign-${key}`} type="date" required aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `campaign-${key}-error` : undefined} {...register(key, { required: 'Renseignez la date.', validate: value => key !== 'date_fin' || !getValues('date_debut') || value >= getValues('date_debut') || 'La date de fin doit être postérieure ou égale à la date de début.' })} />{errors[key] && <p id={`campaign-${key}-error`} className="smtp-field-error" role="alert">{errors[key].message}</p>}</div>)}
    </div><footer className="smtp-footer campagne-detail-actions">{can('campagnes.view') && <Link className="journal-button" to={campaign ? `/campagnes/${campaign.id}${suffix}` : '/campagnes'}>Annuler</Link>}<button type="submit" disabled={isSubmitting || (Boolean(campaign) && !isDirty)}>{isSubmitting ? 'Enregistrement…' : campaign ? 'Enregistrer les modifications' : 'Créer la campagne'}</button></footer></fieldset>
  </form>;
}
