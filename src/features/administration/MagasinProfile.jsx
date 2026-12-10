import { Link } from 'react-router-dom';
import { Save, Store } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useState } from 'react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { magasinError, useMagasin } from './magasin-state';
import './smtp.css';
import './magasin.css';
import useApiOptions from './useApiOptions';
import ReferenceSelect from './ReferenceSelect';
import IvorianPhoneField from '../../components/ui/IvorianPhoneField';
import { internationalPhone, nationalPhone } from '../../components/ui/ivorian-phone';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { validateImageUpload } from '../../components/ui/image-upload';

const fields = [
  { key: 'nom', label: 'Nom du magasin', required: true },
  { key: 'registre_commerce', label: 'Registre de commerce' },
  { key: 'adresse', label: 'Adresse' },
  { key: 'telephone', label: 'Téléphone', type: 'tel' },
  { key: 'cel', label: 'Cellulaire', type: 'tel' },
  { key: 'email', label: 'Adresse e-mail', type: 'email' },
  { key: 'logo', label: 'Logo', asset: true },
  { key: 'favicon', label: 'Favicon', asset: true },
  { key: 'region_id', label: 'Région', relation: 'region' },
  { key: 'departement_id', label: 'Département', relation: 'departement' },
  { key: 'commune_id', label: 'Commune', relation: 'commune' },
  { key: 'statut', label: 'Statut', required: true },
];

function formValues(profile) {
  return Object.fromEntries(fields.map(({ key, relation, type }) => [key, relation ? String(profile[key] ?? '') : type === 'tel' ? nationalPhone(profile[key] ?? '') : profile[key] ?? '']));
}

function belongsTo(item, relation, parentId) {
  const parent = item[`${relation}_id`] ?? item[relation]?.id ?? item[relation];
  return Boolean(parentId) && parent != null && String(parent) === String(parentId);
}

function imageUrl(value) {
  if (typeof value !== 'string' || !value) return undefined;
  try {
    const url = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}

function dateLabel(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toLocaleString('fr-FR') : 'Non renseignée';
}

export default function MagasinProfile({ edit }) {
  const { profile, loading, error, reload } = useMagasin();
  return <section className="smtp-settings" aria-labelledby="magasin-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">{edit ? 'Administration / Profil magasin' : 'Mon magasin / Profil'}</p><h1 id="magasin-title">{edit ? 'Mise à jour du profil magasin' : 'Profil du magasin'}</h1><p>{edit ? 'Modifiez les informations du magasin connecté.' : 'Consultez les coordonnées et les informations de votre magasin.'}</p></div>{!edit && profile && !error && <Link className="magasin-action" to="/administration/magasin">Modifier le profil</Link>}</header>
    {loading ? <p className="smtp-message" role="status">Chargement du profil du magasin…</p> : error ? <div className="smtp-message smtp-error" role="alert"><p>{error}</p><button type="button" onClick={reload}>Réessayer</button></div> : profile && (edit ? <MagasinForm key={profile.id} profile={profile} /> : <MagasinDetails profile={profile} />)}
  </section>;
}

function MagasinDetails({ profile }) {
  return <div className="smtp-form">
    <div className="magasin-identity">{imageUrl(profile.logo) ? <img src={imageUrl(profile.logo)} alt={`Logo de ${profile.nom}`} className="magasin-logo" /> : <Store size={40} aria-hidden="true" />}<div><h2>{profile.nom}</h2><p>{profile.statut || 'Statut non renseigné'}</p></div></div>
    <dl className="magasin-details">
      {fields.filter(field => !['nom', 'statut'].includes(field.key)).map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.relation ? profile[field.relation]?.libelle || profile[field.key] || 'Non renseigné' : profile[field.key] || 'Non renseigné'}</dd></div>)}
      <div><dt>Créé le</dt><dd>{dateLabel(profile.created_at)}</dd></div><div><dt>Mis à jour le</dt><dd>{dateLabel(profile.updated_at)}</dd></div>
    </dl>
  </div>;
}

function MagasinForm({ profile }) {
  const regions = useApiOptions(endpoints.regions);
  const { setProfile } = useMagasin();
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, reset, setError, setValue, control, formState: { errors, isDirty, dirtyFields, isSubmitting } } = useForm({ defaultValues: formValues(profile) });
  const regionId = useWatch({ control, name: 'region_id' });
  const departementId = useWatch({ control, name: 'departement_id' });
  const departements = useApiOptions(regionId ? endpoints.departements : null, regionId);
  const communes = useApiOptions(regionId && departementId ? endpoints.communes : null, `${regionId}:${departementId}`);
  const choices = {
    region: regions,
    departement: { ...departements, options: departements.options.filter(item => belongsTo(item, 'region', regionId)) },
    commune: { ...communes, options: communes.options.filter(item => belongsTo(item, 'departement', departementId)) },
  };

  function changeLocality(field, event) {
    field.onChange(event);
    if (field.name === 'region_id') setValue('departement_id', '', { shouldDirty: true, shouldValidate: true });
    if (field.name !== 'commune_id') setValue('commune_id', '', { shouldDirty: true, shouldValidate: true });
  }
  async function save(values) {
    setSaveError(''); setSaved(false);
    const payload = Object.fromEntries(fields.filter(({ key }) => dirtyFields[key]).map(({ key, relation, type, asset }) => [key, relation ? values[key] === '' ? null : Number(values[key]) : asset && values[key] instanceof File ? values[key] : type === 'tel' ? internationalPhone(values[key]) : values[key].trim()]));
    let body = payload;
    if (Object.values(payload).some(value => value instanceof File)) {
      body = new FormData();
      for (const [key, value] of Object.entries(payload)) body.append(key, value ?? '');
    }
    try {
      const data = await apiClient.patch(endpoints.magasinProfile, body);
      // A 204 response has no body; refresh to obtain the authoritative profile.
      const updated = data && typeof data.nom === 'string' ? data : await apiClient.get(endpoints.magasinProfile);
      if (!updated || typeof updated.nom !== 'string') throw new Error('Invalid profile');
      reset(formValues(updated));
      setProfile(updated);
      setSaved(true);
    } catch (error) {
      const messages = error.response?.data;
      let hasFields = false;
      if ([400, 422].includes(error.response?.status) && messages && typeof messages === 'object') {
        for (const { key } of fields) {
          const message = messages[key];
          if (typeof message === 'string' || Array.isArray(message) && message.every(item => typeof item === 'string')) {
            setError(key, { type: 'server', message: Array.isArray(message) ? message.join(' ') : message }, { shouldFocus: !hasFields });
            hasFields = true;
          }
        }
      }
      setSaveError(hasFields ? 'Vérifiez les champs indiqués ci-dessous.' : magasinError(error, 'enregistrer'));
    }
  }
  return <form className="smtp-form" noValidate onSubmit={handleSubmit(save)} onChange={() => setSaved(false)}>
    <div className="smtp-card-heading"><Store size={24} aria-hidden="true" /><div><h2>Informations du magasin</h2><p>Les champs marqués d’un astérisque sont obligatoires.</p></div></div>
    {saveError && <p className="smtp-message smtp-error" role="alert">{saveError}</p>}
    {saved && <p className="smtp-message smtp-success" role="status">Profil du magasin enregistré.</p>}
    <fieldset disabled={isSubmitting}><legend className="sr-only">Profil du magasin</legend>
      <div className="smtp-grid">
        {fields.map(({ key, label, type = 'text', required, relation, asset }) => {
          if (asset) return <Controller key={key} name={key} control={control} rules={{ validate: validateImageUpload }} render={({ field }) => <ImageUploadField id={`magasin-${key}`} label={label} field={field} error={errors[key]} currentUrl={imageUrl(field.value)} originalValue={profile[key] || ''} />} />;
          if (type === 'tel') return <Controller key={key} name={key} control={control} rules={{ validate: value => !value || /^\d{10}$/.test(value) || 'Saisissez un numéro ivoirien de 10 chiffres.' }} render={({ field }) => <IvorianPhoneField id={`magasin-${key}`} label={label} field={field} error={errors[key]} />} />;
          if (relation) {
            const disabled = relation === 'departement' ? !regionId : relation === 'commune' ? !regionId || !departementId : false;
            const preserveCurrent = relation === 'region' || (String(regionId) === String(profile.region_id) && (relation !== 'commune' || String(departementId) === String(profile.departement_id)));
            return <Controller key={key} name={key} control={control} render={({ field }) => <ReferenceSelect id={`magasin-${key}`} label={label} state={choices[relation]} registration={{ ...field, onChange: event => changeLocality(field, event) }} value={field.value} error={errors[key]} disabled={disabled} placeholder={disabled ? relation === 'departement' ? 'Sélectionnez d’abord une région' : 'Sélectionnez d’abord un département' : 'Sélectionner'} current={preserveCurrent ? { ...profile[relation], id: profile[key] } : undefined} />} />;
          }
          const rules = {
            ...(required ? { required: `Renseignez le champ « ${label} ».`, validate: value => Boolean(value.trim()) || `Renseignez le champ « ${label} ».` } : {}),
            ...(type === 'email' ? { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Saisissez une adresse e-mail valide.' } } : {}),
          };
          const hint = null;
          return <div className="smtp-field" key={key}><label htmlFor={`magasin-${key}`}>{label}{required && <span aria-hidden="true"> *</span>}</label><input id={`magasin-${key}`} type={type} required={required} min={relation ? 1 : undefined} step={relation ? 1 : undefined} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `magasin-${key}-error` : hint ? `magasin-${key}-hint` : undefined} {...register(key, rules)} />{errors[key] ? <p className="smtp-field-error" id={`magasin-${key}-error`} role="alert">{errors[key].message}</p> : hint && <p className="magasin-hint" id={`magasin-${key}-hint`}>{hint}</p>}</div>;
        })}
      </div>
      <footer className="smtp-footer magasin-footer"><Link to="/magasin/profil">Voir le profil</Link><button type="submit" disabled={!isDirty || isSubmitting}><Save size={17} aria-hidden="true" />{isSubmitting ? 'Enregistrement…' : 'Enregistrer les modifications'}</button></footer>
    </fieldset>
  </form>;
}
