export default function ProductFields({ item, readOnly }) {
  return <div className="smtp-grid">
          {Object.entries({ code: 'Code', libelle: 'Libellé' }).map(([name, label]) =>
            <div className="smtp-field" key={name}><label htmlFor={name}>{label}</label>
              <input id={name} name={name} required readOnly={readOnly} defaultValue={item?.[name]} />
            </div>)}
  </div>;
}
