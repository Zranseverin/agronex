export default function PriceFields({ item, creating, readOnly, available, products }) {
  return <div className="smtp-grid">
          <div className="smtp-field"><label htmlFor="product">Produit</label>
            {available ? <select id="product" name="produit_id" required defaultValue="">
              <option value="">{available.length ? 'Choisir un produit' : 'Aucun produit disponible'}</option>
              {available.map(p => <option key={p.id} value={p.code}>{p.libelle} ({p.code})</option>)}
            </select> : <input id="product" name="produit_id" required readOnly={!creating} defaultValue={item?.produit_id} placeholder="Code du produit" />}
            {products.error && <p role="alert">Catalogue indisponible. Saisissez le code du produit.</p>}
          </div>
          <div className="smtp-field"><label htmlFor="amount">Prix (FCFA/kg)</label>
            <input id="amount" name="prix_fcfa_kg" type="number" min="0" max="4294967295" step="1" required readOnly={readOnly} defaultValue={item?.prix_fcfa_kg} />
          </div>
  </div>;
}
