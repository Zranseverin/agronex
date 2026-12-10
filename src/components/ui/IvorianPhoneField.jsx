import { nationalPhone, phoneOperators } from './ivorian-phone';
import './ivorian-phone.css';

export default function IvorianPhoneField({ id, label, field, error }) {
  const number = nationalPhone(field.value);
  const operator = phoneOperators[number.slice(0, 2)];
  return <div className="smtp-field">
    <label htmlFor={id}>{label}</label>
    <div className="ivorian-phone">
      <span className="ivorian-phone-prefix" aria-hidden="true">+225</span>
      <input {...field} id={id} type="tel" inputMode="tel" autoComplete="tel-national" value={number} onChange={event => field.onChange(nationalPhone(event.target.value))} placeholder="07 00 00 00 00" aria-invalid={Boolean(error)} aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`} />
      <span className="ivorian-phone-operator" aria-live="polite" aria-atomic="true">
        {operator && <img src={operator.logo} alt={operator.name} width="48" height="32" />}
      </span>
    </div>
    <p className="magasin-hint" id={`${id}-hint`}>Côte d’Ivoire (+225) · 10 chiffres{operator ? ` · ${operator.name}` : ''}</p>
    {error && <p className="smtp-field-error" role="alert" id={`${id}-error`}>{error.message}</p>}
  </div>;
}
