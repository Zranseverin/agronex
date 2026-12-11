import { useAccess } from './useAccess';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Save, UserRound } from 'lucide-react';
import { getSessionUser, updateSessionUser } from './session';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { userFieldErrors } from '../administration/user-errors';
import IvorianPhoneField from '../../components/ui/IvorianPhoneField';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { validateImageUpload } from '../../components/ui/image-upload';
import { nationalPhone, internationalPhone } from '../../components/ui/ivorian-phone';
import { useMagasin } from '../administration/magasin-state';
import '../administration/smtp.css';
import '../administration/magasin.css';

function label(value) {
  if (typeof value === 'string') return value.trim() || 'Non renseigné';
  if (value && typeof value === 'object') return label(value.nom || value.name || value.libelle || value.label);
  return 'Non renseigné';
}

function formValues(user) {
  return { nom: user?.nom || user?.name || '', prenoms: user?.prenoms || '', email: user?.email || '', telephone: nationalPhone(user?.telephone || user?.phone || ''), photo: user?.photo || '' };
}

export default function UserProfile() {
  const can = useAccess();
  const user = getSessionUser();
  const { profile } = useMagasin();
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const defaults = formValues(user);
  const { register, control, handleSubmit, reset, setError, formState: { errors, isDirty, isSubmitting, dirtyFields } } = useForm({ defaultValues: defaults });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const data = await apiClient.get(endpoints.auth.me, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!data || typeof data.nom !== 'string' || typeof data.email !== 'string') throw new Error('Profil invalide');
        updateSessionUser(data);
        reset(formValues(data));
      } catch {
        if (!controller.signal.aborted) setLoadError('Impossible de charger votre profil. Réessayez.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [reset, attempt]);
  async function save(values) {
    if (!can("profile.edit")) return;
    setSaved(false);
    setSaveError('');
    const payload = Object.fromEntries(Object.keys(defaults).filter(key => dirtyFields[key]).map(key => [key, values[key] instanceof File ? values[key] : key === 'telephone' ? internationalPhone(values[key]) : values[key].trim()]));
    let body = payload;
    if (payload.photo instanceof File) {
      body = new FormData();
      for (const [key, value] of Object.entries(payload)) body.append(key, value);
    }
    try {
      let data = await apiClient.patch(endpoints.auth.me, body);
      if (payload.photo instanceof File && typeof (data?.user || data)?.photo !== 'string') data = await apiClient.get(endpoints.auth.me);
      if (payload.photo instanceof File && typeof (data?.user || data)?.photo !== 'string') throw new Error('Photo non confirmée');
      const updated = { ...user, ...payload, ...(data?.user || data || {}) };
      updateSessionUser(updated);
      reset(formValues(updated));
      setSaved(true);
      setEditing(false);
    } catch (error) {
      Object.entries(userFieldErrors(error, Object.keys(defaults))).forEach(([key, message], index) => setError(key, { type: 'server', message }, { shouldFocus: index === 0 }));
      const status = error.response?.status;
      const detail = error.response?.data?.detail || error.response?.data?.message;
      setSaveError(status === 401 ? 'Votre session a expiré. Reconnectez-vous.' : status === 403 ? 'Vous ne pouvez pas modifier ce profil.' : typeof detail === 'string' ? detail : `Impossible d’enregistrer votre profil.${status ? ` (HTTP ${status})` : ' Vérifiez votre connexion.'}`);
    }
  }
  const fields = [
    ['Rôle', user?.role],
    ['Magasin', user?.magasin || profile?.nom || user?.warehouse],
    ['Statut', user?.statut],
  ];

  return <section className="smtp-settings" aria-labelledby="profile-title">
    <header className="reference-heading"><div><h1 id="profile-title">{editing ? 'Modifier mon profil' : 'Mon profil'}</h1><p>{editing ? 'Modifiez les informations de votre compte connecté.' : 'Consultez les informations de votre compte connecté.'}</p></div>{can("profile.edit") && !editing && !loading && !loadError && user && <button type="button" className="magasin-action" onClick={() => { reset(formValues(user)); setSaved(false); setSaveError(''); setEditing(true); }}>Modifier mon profil</button>}</header>
    {loading && <p className="smtp-message" role="status">Chargement de votre profil…</p>}
    {loadError && <div className="smtp-message smtp-error" role="alert"><p>{loadError}</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Réessayer</button></div>}
    {saved && <p className="smtp-message smtp-success" role="status">Votre profil a été mis à jour.</p>}
    {!loading && !loadError && !editing && <div className="smtp-form">
      <div className="magasin-identity">{user?.photo ? <img src={user.photo} alt="Photo de profil" className="magasin-logo" /> : <UserRound size={40} aria-hidden="true" />}<div><h2>{[user?.prenoms, user?.nom || user?.name].filter(Boolean).join(' ') || 'Mon compte'}</h2><p>{label(user?.role)}</p></div></div>
      <dl className="magasin-details">{[['Nom', user?.nom || user?.name], ['Prénoms', user?.prenoms], ['Adresse e-mail', user?.email], ['Téléphone', user?.telephone || user?.phone], ...fields].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{label(value)}</dd></div>)}</dl>
    </div>}
    {can("profile.edit") && editing && <form className="smtp-form" noValidate onSubmit={handleSubmit(save)} onChange={() => setSaved(false)}>
      {saveError && <p className="smtp-message smtp-error" role="alert">{saveError}</p>}
      <fieldset disabled={loading || Boolean(loadError) || isSubmitting || !user}><legend className="sr-only">Informations personnelles</legend><div className="smtp-grid">
        {[['nom', 'Nom', 'text', 'family-name'], ['prenoms', 'Prénoms', 'text', 'given-name'], ['email', 'Adresse e-mail', 'email', 'email']].map(([key, name, type, autoComplete]) => <div className="smtp-field" key={key}>
          <label htmlFor={`profile-${key}`}>{name}{key !== 'prenoms' && ' *'}</label>
          <input id={`profile-${key}`} type={type} autoComplete={autoComplete} required={key !== 'prenoms'} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `profile-${key}-error` : undefined} {...register(key, { validate: value => key === 'prenoms' || Boolean(value.trim()) || `Renseignez le champ « ${name} ».`, ...(type === 'email' ? { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Saisissez une adresse e-mail valide.' } } : {}) })} />
          {errors[key] && <p className="smtp-field-error" role="alert" id={`profile-${key}-error`}>{errors[key].message}</p>}
        </div>)}
        <Controller name="telephone" control={control} rules={{ validate: value => !value || /^\d{10}$/.test(value) || 'Saisissez un numéro ivoirien de 10 chiffres.' }} render={({ field }) => <IvorianPhoneField id="profile-telephone" label="Téléphone" field={field} error={errors.telephone} />} />
        <Controller name="photo" control={control} rules={{ validate: validateImageUpload }} render={({ field }) => <ImageUploadField id="profile-photo" label="Photo" field={field} error={errors.photo} currentUrl={typeof field.value === 'string' ? field.value || undefined : undefined} originalValue={user?.photo || ''} feminine />} />
      </div><footer className="smtp-footer magasin-footer"><button type="button" disabled={isSubmitting} onClick={() => { reset(formValues(user)); setSaved(false); setSaveError(''); setEditing(false); }}>Annuler</button><button type="submit" disabled={!isDirty || isSubmitting}><Save size={17} aria-hidden="true" />{isSubmitting ? 'Enregistrement…' : 'Enregistrer les modifications'}</button></footer></fieldset>
      <dl className="magasin-details">
      {fields.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{label(value)}</dd></div>)}
    </dl></form>}
  </section>;
}
