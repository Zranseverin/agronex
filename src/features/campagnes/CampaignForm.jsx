import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { detailPath, errorMessage, statuses } from './campaign';
import { useForm } from 'react-hook-form';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useAccess } from '../auth/useAccess';
import { userFieldErrors } from '../administration/user-errors';
const fields = ['code', 'date_debut', 'date_fin', 'statut'];
const defaults = { code: '', date_debut: '', date_fin: '', statut: 'preparation' };

export default function CampaignForm({ campaign, suffix = '' }) {
  'use no memo';
  const can = useAccess();
  const navigate = useNavigate();
  const [error, setErrorMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const original = campaign ? Object.fromEntries(fields.map(key => [key, campaign[key] ?? defaults[key]])) : defaults;
  const { register, handleSubmit, setError, getValues, reset, formState: { errors, isSubmitting, isDirty } } = useForm({ defaultValues: original });

  async function save(values) {
    if (!can(campaign ? 'campaigns.edit' : 'campaigns.create')) return;
    setErrorMessage(''); setSaved(false);
    const payload = { ...values, code: values.code.trim() };
    try {
      const data = campaign ? await apiClient.patch(detailPath(campaign.id), payload) : await apiClient.post(endpoints.campagnes, payload);
      if (!data || data.id == null || typeof data.code !== 'string') throw new Error('Invalid saved campaign');
      if (can('campaigns.view')) navigate(`/campagnes/${data.id}${suffix}`, { replace: true, state: { message: campaign ? 'Campagne enregistrée.' : 'Campagne créée.' } });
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
      <div className="smtp-field"><label htmlFor="campaign-code">Code *</label><input id="campaign-code" placeholder="Ex. : 2026/2027" autoComplete="off" required maxLength={20} aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'campaign-code-error' : undefined} {...register('code', { required: 'Renseignez le code.', maxLength: { value: 20, message: '20 caractères maximum.' }, validate: value => Boolean(value.trim()) || 'Renseignez le code.' })} />{errors.code && <p id="campaign-code-error" className="smtp-field-error" role="alert">{errors.code.message}</p>}</div>
      <div className="smtp-field"><label htmlFor="campaign-status">Statut *</label><select id="campaign-status" required aria-invalid={Boolean(errors.statut)} aria-describedby={errors.statut ? 'campaign-status-error' : undefined} {...register('statut', { required: 'Choisissez le statut.' })}>{Object.entries(statuses).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select>{errors.statut && <p id="campaign-status-error" className="smtp-field-error" role="alert">{errors.statut.message}</p>}</div>
      {[['date_debut', 'Date de début'], ['date_fin', 'Date de fin']].map(([key, label]) => <div className="smtp-field" key={key}><label htmlFor={`campaign-${key}`}>{label} *</label><input id={`campaign-${key}`} type="date" required aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `campaign-${key}-error` : undefined} {...register(key, { required: 'Renseignez la date.', validate: value => key !== 'date_fin' || !getValues('date_debut') || value > getValues('date_debut') || 'La date de fin doit être strictement postérieure à la date de début.' })} />{errors[key] && <p id={`campaign-${key}-error`} className="smtp-field-error" role="alert">{errors[key].message}</p>}</div>)}
    </div><footer className="smtp-footer campagne-detail-actions">{can('campaigns.view') && <Link className="journal-button" to={campaign ? `/campagnes/${campaign.id}${suffix}` : '/campagnes'}>Annuler</Link>}<button type="submit" disabled={isSubmitting || (Boolean(campaign) && !isDirty)}>{isSubmitting ? 'Enregistrement…' : campaign ? 'Enregistrer les modifications' : 'Créer la campagne'}</button></footer></fieldset>
  </form>;
}
