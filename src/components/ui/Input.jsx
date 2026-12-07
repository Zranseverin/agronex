export default function Input({ id, label, error, hint, className = '', ...props }) {
  return (
    <div>
      {label && <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>}
      <input {...props} id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={`ag-input ${className}`} />
      {error ? <p id={`${id}-error`} className="mt-1 text-sm text-red-700">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1 text-sm text-slate-600">{hint}</p>}
    </div>
  );
}
