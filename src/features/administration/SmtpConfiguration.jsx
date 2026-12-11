import { useAccess } from '../auth/useAccess';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Mail, Save } from 'lucide-react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import './smtp.css';

const defaults = { host: '', port: 587, username: '', from_email: '', securite: 'tls', actif: false };
const fields = [
  { key: 'host', label: 'Serveur SMTP', placeholder: 'smtp.example.com', rules: { required: 'Renseignez le serveur SMTP.', validate: value => !/\s|:\/\//.test(value) || 'Saisissez un nom de serveur sans protocole ni espace.' } },
  { key: 'port', label: 'Port', type: 'number', rules: { required: 'Renseignez le port.', valueAsNumber: true, min: { value: 1, message: 'Le port doit être compris entre 1 et 65535.' }, max: { value: 65535, message: 'Le port doit être compris entre 1 et 65535.' }, validate: value => Number.isInteger(value) || 'Le port doit être un nombre entier.' } },
  { key: 'username', label: 'Identifiant SMTP', placeholder: 'noreply@example.com', rules: { required: 'Renseignez l’identifiant SMTP.' } },
  { key: 'from_email', label: 'Adresse e-mail d’expédition', type: 'email', placeholder: 'noreply@example.com', rules: { required: 'Renseignez l’adresse d’expédition.', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Saisissez une adresse e-mail valide.' } } },
];

function errorMessage(error, action) {
  const status = error.response?.status;
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous pour accéder à la configuration.';
  if (status === 403) return 'Vous n’avez pas les droits nécessaires pour gérer la configuration SMTP.';
  if (status === 404) return 'Aucune configuration SMTP disponible pour ce magasin.';
  if (!error.response) return 'Connexion au serveur impossible. Vérifiez votre connexion et réessayez.';
  return `Impossible de ${action} la configuration SMTP. Réessayez.`;
}

export default function SmtpConfiguration() {
  const can = useAccess();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const [missing, setMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { register, reset, handleSubmit, setError, formState: { errors, isSubmitting, isDirty } } = useForm({ defaultValues: defaults });

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await apiClient.get(endpoints.smtp.read, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (data === null) {
          setMissing(true);
          reset(defaults);
          return;
        }
        if (typeof data !== 'object' || Array.isArray(data) || !('host' in data)) throw new Error('Invalid SMTP response');
        setMissing(false);
        if (!controller.signal.aborted) reset(Object.fromEntries(Object.keys(defaults).map(key => [key, data[key] ?? defaults[key]])));
      } catch (error) {
        if (!controller.signal.aborted) {
          if (error.response?.status === 404) {
            setMissing(true);
            reset(defaults);
          } else setLoadError(errorMessage(error, 'charger'));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [attempt, reset]);

  async function save(values) {
    if (!can("settings.edit")) return;
    setSaveError('');
    setSaved(false);
    const payload = { ...values, host: values.host.trim(), username: values.username.trim(), from_email: values.from_email.trim() };
    try {
      if (missing) await apiClient.put(endpoints.smtp.update, payload);
      else await apiClient.patch(endpoints.smtp.update, payload);
      reset(payload);
      setMissing(false);
      setSaved(true);
    } catch (error) {
      const data = error.response?.data;
      let fieldError = false;
      if ([400, 422].includes(error.response?.status) && data && typeof data === 'object') {
        for (const key of Object.keys(defaults)) {
          const message = data[key];
          if (typeof message === 'string' || Array.isArray(message) && message.every(item => typeof item === 'string')) {
            setError(key, { type: 'server', message: Array.isArray(message) ? message.join(' ') : message }, { shouldFocus: !fieldError });
            fieldError = true;
          }
        }
      }
      setSaveError(fieldError ? 'Vérifiez les champs indiqués ci-dessous.' : errorMessage(error, 'enregistrer'));
    }
  }

  return <section className="smtp-settings" aria-labelledby="smtp-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Administration / Configuration</p><h1 id="smtp-title">Configuration SMTP</h1><p>Configurez le serveur d’envoi des e-mails de votre magasin.</p></div></header>
    {loading ? <p role="status" className="smtp-message">Chargement de la configuration…</p> : loadError ? <div role="alert" className="smtp-message smtp-error"><p>{loadError}</p><button type="button" onClick={() => { setLoadError(''); setLoading(true); setAttempt(value => value + 1); }}>Réessayer</button></div> :
      <form className="smtp-form" noValidate onSubmit={handleSubmit(save)} onChange={() => setSaved(false)}>
        {missing && <div className="smtp-message" role="status"><p>Aucune configuration SMTP disponible pour ce magasin. Remplissez le formulaire ci-dessous pour l’enregistrer.</p><button type="button" disabled={isDirty || isSubmitting} onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>Réessayer</button></div>}
        <div className="smtp-card-heading"><Mail size={22} aria-hidden="true" /><div><h2>Serveur de messagerie</h2><p>Les champs marqués d’un astérisque sont obligatoires.</p></div></div>
        {saveError && <p role="alert" className="smtp-message smtp-error">{saveError}</p>}
        {saved && <p role="status" className="smtp-message smtp-success">Configuration SMTP enregistrée.</p>}
        <fieldset disabled={isSubmitting || !can("settings.edit")}>
          <legend className="sr-only">Paramètres SMTP</legend>
          <div className="smtp-grid">
            {fields.map(({ key, label, rules, ...props }) => <div className="smtp-field" key={key}>
              <label htmlFor={`smtp-${key}`}>{label} <span aria-hidden="true">*</span></label>
              <input {...props} type={props.type || 'text'} id={`smtp-${key}`} required autoComplete="off" aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `smtp-${key}-error` : undefined} {...register(key, rules)} />
              {errors[key] && <p id={`smtp-${key}-error`} role="alert" className="smtp-field-error">{errors[key].message}</p>}
            </div>)}
            <div className="smtp-field"><label htmlFor="smtp-securite">Sécurité <span aria-hidden="true">*</span></label><select id="smtp-securite" {...register('securite', { required: 'Choisissez la sécurité.' })} aria-invalid={Boolean(errors.securite)} aria-describedby={errors.securite ? 'smtp-securite-error' : undefined}><option value="tls">TLS</option><option value="ssl">SSL</option><option value="none">Aucune</option></select>{errors.securite && <p id="smtp-securite-error" role="alert" className="smtp-field-error">{errors.securite.message}</p>}</div>
          </div>
          <label className="smtp-active" htmlFor="smtp-actif"><input id="smtp-actif" type="checkbox" {...register('actif')} /><span><strong>Activer l’envoi des e-mails</strong><small>Utiliser cette configuration pour les e-mails du magasin.</small></span></label>
          {errors.actif && <p role="alert" className="smtp-field-error">{errors.actif.message}</p>}
          <footer className="smtp-footer"><span>{missing ? 'Nouvelle configuration' : isDirty ? 'Modifications non enregistrées' : 'Configuration à jour'}</span>{can("settings.edit") && <button type="submit" disabled={isSubmitting || (!missing && !isDirty)}><Save size={17} aria-hidden="true" />{isSubmitting ? 'Enregistrement…' : missing ? 'Enregistrer la configuration' : 'Enregistrer les modifications'}</button>}</footer>
        </fieldset>
      </form>}
  </section>;
}
