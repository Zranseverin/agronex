import { useAccess } from '../auth/useAccess';
import { useEffect, useRef, useState } from 'react';
import { CheckCheck, KeyRound, Plus, Save, Search, ShieldCheck, Trash2, UsersRound } from 'lucide-react';
import { endpoints } from '../../api/endpoints';
import useApiOptions from './useApiOptions';
import { accessError, roleName, rolesApi } from './roles-api';
import { useAccessModules, useRoleContract, useRoleDetail } from './useRoleAccess';
import { userFieldErrors } from './user-errors';
import './smtp.css';
import './magasin.css';
import './roles-permissions.css';

export default function RolesPermissions() {
  const can = useAccess();
  const roles = useApiOptions(endpoints.roles);
  const catalog = useAccessModules();
  const contract = useRoleContract();
  const [selectedId, setSelectedId] = useState(null);
  const detail = useRoleDetail(selectedId);
  const [newRole, setNewRole] = useState(false);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [busy, setBusy] = useState(false);
  const editorRef = useRef(null);
  const dirtyRef = useRef(false);
  const filtered = roles.options.filter(role => roleName(role).toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr')));

  function openRole(role) {
    if (busy) return;
    if ((!role && newRole) || (role && !newRole && String(selectedId) === String(role.id))) return;
    if (dirtyRef.current && !window.confirm('Abandonner les modifications non enregistrées ?')) return;
    dirtyRef.current = false;
    setNewRole(!role);
    setSelectedId(role?.id ?? null);
    setMessage('');
    setDeleteError('');
    requestAnimationFrame(() => editorRef.current?.focus());
  }

  async function saveRole(draft) {
    if (!can(newRole ? "roles.create" : "roles.edit")) return;
    setBusy(true);
    setMessage('');
    try {
      const payload = { [contract.name]: draft.libelle, [contract.permissions]: draft.permissions };
      if (contract.description) payload.description = draft.description;
      if (contract.code) payload.code = draft.code;
      if (newRole) await rolesApi.create(payload);
      else await rolesApi.update(selectedId, payload);
      dirtyRef.current = false;
      setMessage(newRole ? 'Rôle créé.' : 'Rôle enregistré.');
      setNewRole(false);
      setSelectedId(null);
      roles.retry();
      return null;
    } catch (error) {
      const fields = userFieldErrors(error, [contract.name, 'code', 'description', contract.permissions]);
      return { fields, message: Object.keys(fields).length ? 'Vérifiez les champs indiqués ci-dessous.' : accessError(error) };
    } finally { setBusy(false); }
  }

  async function deleteRole() {
    if (!can("roles.delete")) return;
    setBusy(true);
    setDeleteError('');
    try {
      await rolesApi.remove(selectedId);
      dirtyRef.current = false;
      setSelectedId(null);
      setMessage('Rôle supprimé.');
      roles.retry();
    } catch (error) { setDeleteError(accessError(error)); }
    finally { setBusy(false); }
  }

  return <section className="smtp-settings" aria-labelledby="access-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Administration / Gestion des accès</p><h1 id="access-title">Rôles et permissions</h1><p>Gérez les rôles et les actions autorisées pour le magasin connecté.</p></div>{can("roles.create") && <button type="button" className="access-heading-action" disabled={busy} onClick={() => openRole(null)}><Plus size={18} aria-hidden="true" />Nouveau rôle</button>}</header>
    {message && <p className="smtp-message smtp-success" role="status">{message}</p>}
    {deleteError && <p className="smtp-message smtp-error" role="alert">{deleteError}</p>}
    <div className="access-layout">
      <section className="access-card" aria-labelledby="roles-list-title">
        <div className="access-card-title"><UsersRound size={20} aria-hidden="true" /><h2 id="roles-list-title">Rôles</h2>{!roles.loading && !roles.error && <span className="access-count">{roles.options.length}</span>}</div>
        <label className="access-search"><span className="sr-only">Rechercher un rôle</span><Search size={17} aria-hidden="true" /><input type="search" placeholder="Rechercher un rôle…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        {roles.loading ? <p role="status" className="access-empty">Chargement des rôles…</p> : roles.error ? <div className="smtp-message smtp-error" role="alert"><p>{roles.error}</p><button type="button" onClick={roles.retry}>Recharger les rôles</button></div> : !filtered.length ? <p className="access-empty">{roles.options.length ? 'Aucun rôle ne correspond à votre recherche.' : 'Aucun rôle. Créez votre premier rôle.'}</p> : <div className="access-role-list" aria-label="Liste des rôles">{filtered.map(role => {
          const count = role.permissions_count ?? role.permissions?.length;
          return <button type="button" key={role.id} className="access-role" disabled={busy} aria-pressed={!newRole && String(selectedId) === String(role.id)} onClick={() => openRole(role)}><ShieldCheck size={20} aria-hidden="true" /><span><strong>{roleName(role)}</strong><small>{count == null ? role.code || 'Consulter le rôle' : `${count} permission${count !== 1 ? 's' : ''}`}</small></span></button>;
        })}</div>}
      </section>
      <section className="access-card access-editor" ref={editorRef} tabIndex={-1} aria-labelledby="role-editor-title">
        {!newRole && detail.loading ? <div className="access-empty"><h2 id="role-editor-title">Chargement du rôle</h2><p role="status">Chargement des informations et permissions…</p></div> : !newRole && detail.error ? <div className="smtp-message smtp-error" role="alert"><h2 id="role-editor-title">Rôle indisponible</h2><p>{detail.error}</p><button type="button" onClick={detail.retry}>Recharger le rôle</button></div> : newRole || detail.role ? <RoleEditor key={newRole ? 'new' : selectedId} role={detail.role} contract={contract} catalog={catalog} busy={busy} onSave={saveRole} onDelete={deleteRole} onDirty={value => { dirtyRef.current = value; if (value) setMessage(''); }} /> : <div className="access-empty"><ShieldCheck size={40} aria-hidden="true" /><h2 id="role-editor-title">Sélectionnez un rôle</h2><p>Modifiez ses informations et ses permissions, ou créez un nouveau rôle.</p></div>}
      </section>
    </div>
  </section>;
}

function RoleEditor({ role, contract, catalog, busy, onSave, onDelete, onDirty }) {
  const can = useAccess();
  const canSave = can(role ? "roles.edit" : "roles.create");
  const [name, setName] = useState(role ? roleName(role) : '');
  const [code, setCode] = useState(role?.code ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [permissions, setPermissions] = useState((role?.permissions ?? []).map(String));
  const [moduleSearch, setModuleSearch] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dirty, setDirty] = useState(false);
  const nameRef = useRef(null);
  const codeRef = useRef(null);
  useEffect(() => {
    if (busy) return;
    if (errors.name) nameRef.current?.focus();
    else if (errors.code) codeRef.current?.focus();
  }, [busy, errors.name, errors.code]);
  const allPermissions = catalog.modules.flatMap(module => module.permissions);
  const allIds = allPermissions.map(permission => String(permission.id));
  const knownIds = new Set(allIds);
  const unknownCount = permissions.filter(id => !knownIds.has(id)).length;
  const visibleModules = catalog.modules.filter(module => module.label.toLocaleLowerCase('fr').includes(moduleSearch.toLocaleLowerCase('fr')));

  function changed() { setDirty(true); onDirty(true); }
  function selectPermissions(ids, checked) {
    setPermissions(current => checked ? [...new Set([...current, ...ids])] : current.filter(id => !ids.includes(id)));
    changed();
  }
  async function submit(event) {
    event.preventDefault();
    if (!canSave || busy || !contract || catalog.loading || catalog.error) return;
    if (!name.trim()) { setErrors({ name: 'Renseignez le nom du rôle.' }); nameRef.current?.focus(); return; }
    if (contract.code?.required && !code.trim()) { setErrors({ code: 'Renseignez le code du rôle.' }); codeRef.current?.focus(); return; }
    const originalIds = [...allPermissions.map(permission => permission.id), ...(role?.permissions ?? [])];
    const ids = new Map(originalIds.map(id => [String(id), id]));
    const result = await onSave({ libelle: name.trim(), code: code.trim(), description: description.trim(), permissions: permissions.map(id => ids.get(id)) });
    if (result) {
      setServerError(result.message);
      setErrors({ name: result.fields[contract.name], code: result.fields.code, description: result.fields.description, permissions: result.fields[contract.permissions] });
    } else { setDirty(false); onDirty(false); }
  }

  return <form onSubmit={submit} noValidate>
    <div className="access-card-title"><ShieldCheck size={22} aria-hidden="true" /><h2 id="role-editor-title">{role ? roleName(role) : 'Nouveau rôle'}</h2></div>
    {serverError && <p className="smtp-message smtp-error" role="alert">{serverError}</p>}
    <fieldset disabled={busy}>
    <fieldset disabled={!canSave}>
    <div className="smtp-field"><label htmlFor="role-name">Nom du rôle <span aria-hidden="true">*</span></label><input ref={nameRef} id="role-name" value={name} onChange={event => { setName(event.target.value); setErrors(current => ({ ...current, name: '' })); changed(); }} placeholder="Ex. : Responsable du magasin" maxLength={150} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'role-name-error' : undefined} />{errors.name && <p className="smtp-field-error" role="alert" id="role-name-error">{errors.name}</p>}</div>
    {contract?.code && <div className="smtp-field access-description"><label htmlFor="role-code">Code du rôle{contract.code.required && <span aria-hidden="true"> *</span>}</label><input ref={codeRef} id="role-code" value={code} onChange={event => { setCode(event.target.value); setErrors(current => ({ ...current, code: '' })); changed(); }} placeholder="Ex. : RESPONSABLE_MAGASIN" required={contract.code.required} maxLength={contract.code.max_length || 100} aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'role-code-error' : undefined} />{errors.code && <p className="smtp-field-error" role="alert" id="role-code-error">{errors.code}</p>}</div>}
    {contract?.description && <div className="smtp-field access-description"><label htmlFor="role-description">Description</label><textarea id="role-description" value={description} onChange={event => { setDescription(event.target.value); changed(); }} placeholder="Décrivez les responsabilités de ce rôle." rows={2} maxLength={500} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'role-description-error' : undefined} />{errors.description && <p className="smtp-field-error" role="alert" id="role-description-error">{errors.description}</p>}</div>}
    <div className="access-permissions"><div className="access-permissions-heading"><div><h3>Modules et actions</h3><p>{permissions.length} permission{permissions.length !== 1 ? 's' : ''} sélectionnée{permissions.length !== 1 ? 's' : ''}</p></div><KeyRound size={22} aria-hidden="true" /></div>
      {catalog.loading ? <p role="status">Chargement des permissions…</p> : catalog.error ? <div className="smtp-message smtp-error" role="alert"><p>{catalog.error}</p><button type="button" onClick={catalog.retry}>Recharger les permissions</button></div> : <>
      {unknownCount > 0 && <p className="access-note">{unknownCount} permission(s) déjà associée(s) ne figurent pas dans ce catalogue. Elles seront conservées à l’enregistrement.</p>}
      <label className="access-search"><span className="sr-only">Rechercher un module</span><Search size={17} aria-hidden="true" /><input type="search" placeholder="Rechercher un module…" value={moduleSearch} onChange={event => setModuleSearch(event.target.value)} /></label>
      {canSave && <div className="access-bulk"><button type="button" onClick={() => selectPermissions(allIds, true)} disabled={!allIds.length}><CheckCheck size={16} aria-hidden="true" />Tout sélectionner</button><button type="button" onClick={() => selectPermissions(allIds, false)} disabled={!allIds.length}>Tout désélectionner</button></div>}
      {!visibleModules.length ? <p className="access-empty">{catalog.modules.length ? 'Aucun module ne correspond à votre recherche.' : 'Aucune permission disponible.'}</p> : <div className="access-modules">{visibleModules.map(module => {
        const ids = module.permissions.map(permission => String(permission.id));
        const count = ids.filter(id => permissions.includes(id)).length;
        return <fieldset className="access-module" key={module.id}><legend>{module.label}</legend><label className="access-module-toggle"><input type="checkbox" checked={count === ids.length} ref={element => { if (element) element.indeterminate = count > 0 && count < ids.length; }} onChange={event => selectPermissions(ids, event.target.checked)} /><span>Toutes les actions de {module.label}</span><small>{count}/{ids.length}</small></label><div className="access-action-grid">{module.permissions.map(permission => <label className="access-action" key={permission.id}><input type="checkbox" aria-label={`${permission.label} — ${module.label}`} checked={permissions.includes(String(permission.id))} onChange={event => selectPermissions([String(permission.id)], event.target.checked)} /><span>{permission.label}</span></label>)}</div></fieldset>;
      })}</div>}
      </>}
      {errors.permissions && <p className="smtp-field-error" role="alert">{errors.permissions}</p>}
    </div>
    </fieldset>
    <div className="access-editor-footer">{role && can("roles.delete") ? <button type="button" className="access-delete" onClick={() => setConfirmDelete(true)}><Trash2 size={16} aria-hidden="true" />Supprimer le rôle</button> : <span>{dirty ? 'Modifications non enregistrées' : 'Nouveau rôle'}</span>}{canSave && <button type="submit" className="access-save" disabled={busy || !contract || catalog.loading || Boolean(catalog.error) || (Boolean(role) && !dirty)}><Save size={16} aria-hidden="true" />{busy ? 'Enregistrement…' : 'Enregistrer le rôle'}</button>}</div>
    {can("roles.delete") && confirmDelete && <div className="smtp-message smtp-error" role="alert"><p>Supprimer le rôle « {roleName(role)} » ? Un rôle déjà attribué ne peut pas être supprimé.</p><div className="access-bulk"><button type="button" onClick={() => setConfirmDelete(false)}>Annuler</button><button type="button" className="access-delete" onClick={onDelete}>Confirmer la suppression</button></div></div>}
    </fieldset>
  </form>;
}
