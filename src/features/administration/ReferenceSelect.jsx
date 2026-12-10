export default function ReferenceSelect({ id, label, state, registration, error, current, value, required = false, disabled = false, placeholder = 'Sélectionner' }) {
  const { options, loading, error: loadError, retry } = state;
  const preserveCurrent = current?.id != null && !options.some(item => String(item.id) === String(current.id));
  return <div className="smtp-field">
    <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
    <select id={id} required={required} disabled={disabled || loading || Boolean(loadError)} aria-invalid={Boolean(error)} aria-describedby={error || loading || loadError || !options.length ? `${id}-message` : undefined} {...registration} {...(value !== undefined ? { value } : {})}>
      <option value="">{loading ? 'Chargement…' : placeholder}</option>
      {preserveCurrent && <option value={current.id}>{current.libelle || current.nom || `Choix actuel (${current.id})`}</option>}
      {options.map(item => <option key={item.id} value={item.id}>{item.libelle || item.nom || item.code || item.id}</option>)}
    </select>
    {error ? <p className="smtp-field-error" role="alert" id={`${id}-message`}>{error.message}</p> : loadError ? <div className="reference-choice-status" id={`${id}-message`}><p role="alert">{loadError}</p><button type="button" onClick={retry}>Réessayer</button></div> : loading ? <p className="magasin-hint" id={`${id}-message`}>Chargement des choix…</p> : !options.length && <p className="magasin-hint" id={`${id}-message`}>{disabled ? placeholder : 'Aucun choix disponible.'}</p>}
  </div>;
}
