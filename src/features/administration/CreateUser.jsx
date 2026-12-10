import { useCallback, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { UserPlus } from 'lucide-react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useMagasin } from './magasin-state';
import useApiOptions from './useApiOptions';
import ReferenceSelect from './ReferenceSelect';
import { creationError, userFieldErrors } from './user-errors';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { validateImageUpload } from '../../components/ui/image-upload';
import IvorianPhoneField from '../../components/ui/IvorianPhoneField';
import { internationalPhone } from '../../components/ui/ivorian-phone';
import './smtp.css';
import './magasin.css';

const defaults = { nom: '', prenoms: '', email: '', telephone: '', photo: '', role_id: '', statut: 'actif' };
const fields = [
  { key: 'nom', label: 'Nom', required: true, autoComplete: 'family-name' },
  { key: 'prenoms', label: 'Prénoms', required: true, autoComplete: 'given-name' },
  { key: 'email', label: 'Adresse e-mail', type: 'email', required: true, autoComplete: 'email' },
  { key: 'telephone', label: 'Téléphone', type: 'tel', autoComplete: 'tel' },
  { key: 'photo', label: 'Photo', asset: true },
];

export default function CreateUser() {
  const { profile } = useMagasin();
  const roles = useApiOptions(endpoints.roles);
  const [serverError, setServerError] = useState('');
  const [created, setCreated] = useState(null);
  const { register, handleSubmit, reset, setError, setFocus, control, formState: { errors, isSubmitting } } = useForm({ defaultValues: defaults, shouldFocusError: false });
  const [validationFailed, setValidationFailed] = useState(false);
  const focusSummary = useCallback(element => { element?.focus(); }, []);

  function showValidationErrors() {
    setServerError('');
    setValidationFailed(true);
  }

  async function create(values) {
    setServerError('');
    setValidationFailed(false);
    const payload = { nom: values.nom.trim(), prenoms: values.prenoms.trim(), email: values.email.trim(), role_id: Number(values.role_id), statut: values.statut.trim(), ...(values.telephone ? { telephone: internationalPhone(values.telephone) } : {}), ...(values.photo instanceof File ? { photo: values.photo } : {}) };
    let body = payload;
    if (payload.photo) {
      body = new FormData();
      for (const [key, value] of Object.entries(payload)) body.append(key, value);
    }
    try {
      const data = await apiClient.post(endpoints.users, body);
      setCreated({ nom: data?.nom || payload.nom, prenoms: data?.prenoms || payload.prenoms, email: data?.email || payload.email, email_envoye: data?.email_envoye });
      reset(defaults);
    } catch (error) {
      const fieldErrors = userFieldErrors(error, Object.keys(defaults));
      for (const [index, [key, message]] of Object.entries(fieldErrors).entries()) {
        setError(key, { type: 'server', message }, { shouldFocus: index === 0 });
      }
      setServerError(creationError(error, Object.keys(fieldErrors)));
    }
  }

  return <section className="smtp-settings" aria-labelledby="create-user-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Administration / Création de compte</p><h1 id="create-user-title">Créer un utilisateur</h1><p>{profile?.nom ? `Ajoutez un utilisateur au magasin « ${profile.nom} ».` : 'Ajoutez un utilisateur au magasin de votre session.'}</p></div></header>
    {created ? <div className="smtp-form"><div className="smtp-message smtp-success" role="status"><strong>Compte créé.</strong><p>{created.prenoms} {created.nom} — {created.email}</p><p>{created.email_envoye === true ? 'L’e-mail a été envoyé au nouvel utilisateur.' : created.email_envoye === false ? 'Le compte est créé, mais l’e-mail n’a pas été envoyé. Vérifiez la configuration SMTP du magasin.' : 'Le serveur n’a pas indiqué si un e-mail a été envoyé.'}</p></div><div className="smtp-footer"><button type="button" onClick={() => { setCreated(null); setServerError(''); }}>Créer un autre utilisateur</button></div></div> :
      <form className="smtp-form" noValidate onSubmit={handleSubmit(create, showValidationErrors)}>
        <div className="smtp-card-heading"><UserPlus size={24} aria-hidden="true" /><div><h2>Informations du compte</h2><p>Le compte sera associé au magasin connecté. Les champs marqués d’un astérisque sont obligatoires.</p></div></div>
        {serverError && <p className="smtp-message smtp-error" role="alert">{serverError}</p>}
        {validationFailed && Object.keys(errors).length > 0 && <div className="smtp-message smtp-error" role="alert" tabIndex={-1} ref={focusSummary}>
          <p>Le compte n’a pas été créé. Corrigez les champs suivants :</p>
          <ul>{Object.entries(errors).map(([key, error]) => <li key={key}><a href={`#user-${key}`} onClick={event => { event.preventDefault(); setFocus(key); }}>{error.message}</a></li>)}</ul>
        </div>}
        <fieldset disabled={isSubmitting}><legend className="sr-only">Nouvel utilisateur</legend><div className="smtp-grid">
          {fields.map(({ key, label, required, type = 'text', autoComplete, asset }) => {
            if (type === 'tel') return <Controller key={key} name={key} control={control} rules={{ validate: value => !value || /^\d{10}$/.test(value) || 'Saisissez un numéro ivoirien de 10 chiffres.' }} render={({ field }) => <IvorianPhoneField id={`user-${key}`} label={label} field={field} error={errors[key]} />} />;
            if (asset) return <Controller key={key} name={key} control={control} rules={{ validate: validateImageUpload }} render={({ field }) => <ImageUploadField id={`user-${key}`} label={label} field={field} error={errors[key]} feminine />} />;
            const rules = { ...(required ? { required: `Renseignez le champ « ${label} ».`, validate: value => Boolean(value.trim()) || `Renseignez le champ « ${label} ».` } : {}), ...(type === 'email' ? { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Saisissez une adresse e-mail valide.' } } : {}) };
            return <div className="smtp-field" key={key}><label htmlFor={`user-${key}`}>{label}{required && <span aria-hidden="true"> *</span>}</label><input id={`user-${key}`} type={type} autoComplete={autoComplete || 'off'} required={required} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `user-${key}-error` : undefined} {...register(key, rules)} />{errors[key] && <p className="smtp-field-error" role="alert" id={`user-${key}-error`}>{errors[key].message}</p>}</div>;
          })}
          <ReferenceSelect id="user-role" label="Rôle" required state={roles} registration={register('role_id', { required: 'Choisissez un rôle.', validate: value => roles.options.some(role => String(role.id) === String(value)) || 'Choisissez un rôle disponible pour ce magasin.' })} error={errors.role_id} />
          <div className="smtp-field"><label htmlFor="user-statut">Statut <span aria-hidden="true">*</span></label><input id="user-statut" required aria-invalid={Boolean(errors.statut)} aria-describedby={errors.statut ? 'user-statut-error' : undefined} {...register('statut', { required: 'Renseignez le statut.', validate: value => Boolean(value.trim()) || 'Renseignez le statut.' })} />{errors.statut && <p className="smtp-field-error" id="user-statut-error" role="alert">{errors.statut.message}</p>}</div>
        </div><footer className="smtp-footer magasin-footer"><span>Vérifiez les coordonnées avant de créer le compte.</span><button type="submit" disabled={isSubmitting || roles.loading || Boolean(roles.error) || !roles.options.length}><UserPlus size={17} aria-hidden="true" />{isSubmitting ? 'Création…' : 'Créer le compte'}</button></footer></fieldset>
      </form>}
  </section>;
}
