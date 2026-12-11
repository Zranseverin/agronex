import { useAccess } from '../auth/useAccess';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Layers, Plus, Search } from 'lucide-react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import useApiOptions from './useApiOptions';
import { accessError } from './roles-api';
import { userFieldErrors } from './user-errors';
import { applicationModules } from '../../config/application-permissions';
import { registerApplicationPermissions } from './register-application-permissions';
import './smtp.css';
import './magasin.css';
import './roles-permissions.css';
import './modules-actions.css';

export default function ModulesActions() {
  const can = useAccess();
  const catalog = useApiOptions(endpoints.permissionModules);
  const [newModule, setNewModule] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [serverError, setServerError] = useState('');
  const [registering, setRegistering] = useState(false);
  const [progress, setProgress] = useState(null);
  const { register, handleSubmit, reset, setError, setFocus, formState: { errors, isSubmitting } } = useForm({ defaultValues: { module: '', code: '', libelle: '' }, mode: 'onBlur' });
  const busy = isSubmitting || registering;
  const groups = new Map();
  for (const group of catalog.options) {
    const name = group.module || 'Général';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(...(group.permissions || []));
  }
  const names = [...groups.keys()].sort((a, b) => a.localeCompare(b, 'fr'));
  const visible = names.filter(name => `${name} ${groups.get(name).map(item => `${item.libelle} ${item.code}`).join(' ')}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr')));

  function changeMode(value) {
    setNewModule(value);
    reset({ module: '', code: '', libelle: '' });
    setMessage('');
    setServerError('');
  }

  async function registerAll() {
    if (!can("permissions.create")) return;
    setRegistering(true);
    setMessage('');
    setServerError('');
    setProgress(null);
    try {
      const result = await registerApplicationPermissions(setProgress);
      setMessage(`Catalogue commun enregistré : ${result.created} action(s) créée(s), ${result.skipped} déjà présente(s).`);
    } catch (error) {
      const partial = error.registration;
      setServerError(`${partial ? `Arrêt sur « ${partial.action} » après ${partial.created} création(s). ` : ''}${accessError(error)} Vous pouvez relancer pour compléter les actions manquantes.`);
    } finally {
      setRegistering(false);
      setProgress(null);
      catalog.retry();
    }
  }

  async function create(values) {
    if (!can("permissions.create")) return;
    setMessage('');
    setServerError('');
    const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
    try {
      await apiClient.post(newModule ? endpoints.permissionModules : endpoints.permissions, payload);
      setMessage(newModule ? `Module « ${payload.module} » et première action créés.` : `Action « ${payload.libelle} » créée.`);
      reset({ module: payload.module, code: '', libelle: '' });
      setNewModule(false);
      catalog.retry();
    } catch (error) {
      const fields = userFieldErrors(error, ['module', 'code', 'libelle']);
      Object.entries(fields).forEach(([key, message], index) => setError(key, { type: 'server', message }, { shouldFocus: index === 0 }));
      setServerError(Object.keys(fields).length ? 'Corrigez les champs indiqués.' : accessError(error));
    }
  }

  return <section className="smtp-settings" aria-labelledby="modules-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Administration / Gestion des accès</p><h1 id="modules-title">Modules et actions</h1><p>Catalogue commun à tous les magasins. Les rôles et leurs attributions restent propres à chaque magasin.</p></div></header>
    <div className="access-card"><h2>Modules de l’application</h2><p className="access-note">Enregistrez les {applicationModules.length} modules et leurs {applicationModules.reduce((sum, group) => sum + group.actions.length, 0)} actions dans le catalogue partagé, y compris les modules prévus. Les codes existants seront conservés.</p><details><summary>Voir les modules et actions à enregistrer</summary><ul>{applicationModules.map(group => <li key={group.module}><strong>{group.libelle}</strong> : {group.actions.map(action => action.libelle.split(' — ')[0]).join(', ')}.</li>)}</ul></details>{can("permissions.create") && <button type="button" className="access-heading-action" disabled={busy || catalog.loading || Boolean(catalog.error)} onClick={registerAll}>{registering ? 'Enregistrement…' : 'Enregistrer tous les modules et actions'}</button>}{registering && <p role="status">{progress ? `${progress.created + progress.skipped} / ${progress.total} actions traitées.` : 'Vérification du catalogue partagé…'}</p>}</div>
    {message && <p className="smtp-message smtp-success" role="status">{message}</p>}
    {serverError && <p className="smtp-message smtp-error" role="alert">{serverError}</p>}
    <div className="access-layout">
      <section className="access-card" aria-labelledby="modules-catalog-title">
        <div className="access-card-title"><Layers size={20} aria-hidden="true" /><h2 id="modules-catalog-title">Catalogue des modules</h2><span className="access-count">{names.length}</span></div>
        <label className="access-search"><span className="sr-only">Rechercher un module ou une action</span><Search size={17} aria-hidden="true" /><input type="search" placeholder="Rechercher…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        {catalog.loading ? <p className="access-empty" role="status">Chargement des modules…</p> : catalog.error ? <div className="smtp-message smtp-error" role="alert"><p>{catalog.error}</p><button type="button" onClick={catalog.retry}>Réessayer</button></div> : !visible.length ? <p className="access-empty">{names.length ? 'Aucun résultat pour cette recherche.' : 'Aucun module. Créez un module avec sa première action.'}</p> : <div className="modules-catalog">{visible.map(name => <article className="modules-group" key={name}><h3>{name}</h3><ul>{groups.get(name).map(action => <li key={action.id}><strong>{action.libelle}</strong><small>{action.code}</small></li>)}</ul>{can("permissions.create") && <button type="button" disabled={busy} onClick={() => { setNewModule(false); reset({ module: name, code: '', libelle: '' }); setMessage(''); setServerError(''); setFocus('libelle'); }}><Plus size={16} aria-hidden="true" />Ajouter une action</button>}</article>)}</div>}
      </section>
      {can("permissions.create") && <section className="access-card access-editor" aria-labelledby="module-form-title">
        <div className="modules-modes"><button type="button" aria-pressed={newModule} disabled={busy} onClick={() => changeMode(true)}>Nouveau module</button><button type="button" aria-pressed={!newModule} disabled={busy || !names.length} onClick={() => changeMode(false)}>Nouvelle action</button></div>
        <h2 id="module-form-title">{newModule ? 'Créer un module et sa première action' : 'Ajouter une action à un module'}</h2>
        <form noValidate onSubmit={handleSubmit(create)}>
          <fieldset disabled={busy || catalog.loading || Boolean(catalog.error)}><legend className="sr-only">Module et action</legend><div className="modules-fields">
            <div className="smtp-field"><label htmlFor="action-module">Module *</label>{newModule ? <input id="action-module" maxLength={40} placeholder="Ex. : stocks" aria-invalid={Boolean(errors.module)} aria-describedby={errors.module ? 'action-module-error' : 'action-module-hint'} {...register('module', { required: 'Renseignez le module.', validate: value => Boolean(value.trim()) || 'Renseignez le module.', maxLength: { value: 40, message: '40 caractères maximum.' } })} /> : <select id="action-module" aria-invalid={Boolean(errors.module)} aria-describedby={errors.module ? 'action-module-error' : undefined} {...register('module', { required: 'Choisissez un module.' })}><option value="">Choisir un module</option>{names.map(name => <option key={name} value={name}>{name}</option>)}</select>}{newModule && <p className="magasin-hint" id="action-module-hint">Le module sera créé avec sa première action.</p>}{errors.module && <p id="action-module-error" className="smtp-field-error" role="alert">{errors.module.message}</p>}</div>
            {[['libelle', 'Libellé de l’action', 150, 'Ex. : Consulter les stocks'], ['code', 'Code unique de l’action', 80, 'Ex. : stocks.consulter']].map(([key, name, max, placeholder]) => <div className="smtp-field" key={key}><label htmlFor={`action-${key}`}>{name} *</label><input id={`action-${key}`} maxLength={max} placeholder={placeholder} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `action-${key}-error` : undefined} {...register(key, { required: `Renseignez le champ « ${name} ».`, validate: value => Boolean(value.trim()) || `Renseignez le champ « ${name} ».`, maxLength: { value: max, message: `${max} caractères maximum.` } })} />{errors[key] && <p id={`action-${key}-error`} className="smtp-field-error" role="alert">{errors[key].message}</p>}</div>)}
          </div><div className="access-editor-footer"><span>Les champs * sont obligatoires.</span><button type="submit" className="access-save" disabled={busy || catalog.loading || Boolean(catalog.error)}><Plus size={16} aria-hidden="true" />{isSubmitting ? 'Création…' : newModule ? 'Créer le module et l’action' : 'Créer l’action'}</button></div></fieldset>
        </form>
      </section>}
    </div>
  </section>;
}
