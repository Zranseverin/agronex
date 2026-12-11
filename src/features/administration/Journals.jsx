import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardList, Eye, LogIn, RefreshCw } from 'lucide-react';
import { apiClient } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { journalDate, journalError, journalPageQuery, journalValues } from './journals-api';
import './smtp.css';
import './roles-permissions.css';
import './journals.css';

const definitions = {
  audit: { title: 'Journal d’audit', description: 'Consultez les actions réalisées sur les données de votre magasin.', endpoint: endpoints.journalAudit, route: '/administration/journal-audit', date: 'date_action', icon: ClipboardList },
  connexions: { title: 'Journal de connexion', description: 'Consultez les tentatives de connexion des utilisateurs de votre magasin.', endpoint: endpoints.journalConnexions, route: '/administration/journal-connexions', date: 'date_connexion', icon: LogIn },
};

function value(data) { return data == null || data === '' ? 'Non renseigné' : String(data); }

function Result({ success }) {
  return <span className={`journal-result ${success === true ? 'is-success' : success === false ? 'is-failure' : ''}`}>{success === true ? 'Réussie' : success === false ? 'Échouée' : 'Non renseigné'}</span>;
}

export default function Journals({ kind }) {
  'use no memo';
  const config = definitions[kind];
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const path = id == null ? `${config.endpoint}${query ? `?${query}` : ''}` : `${config.endpoint}${encodeURIComponent(id)}/`;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const key = `${path}:${attempt}`;
  const current = state?.key === key ? state : { loading: true };
  const Icon = config.icon;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await apiClient.get(path, { signal: controller.signal });
        let result;
        if (id != null) {
          if (!data || typeof data !== 'object' || Array.isArray(data) || String(data.id) !== id) throw new Error('Invalid journal detail');
          result = { entry: data };
        } else {
          if (!data || !Array.isArray(data.results) || !Number.isInteger(data.count) || data.count < 0 || data.results.some(item => !item || !['string', 'number'].includes(typeof item.id))) throw new Error('Invalid journal list');
          result = { entries: data.results, count: data.count, next: journalPageQuery(data.next, config.endpoint), previous: journalPageQuery(data.previous, config.endpoint) };
        }
        if (!controller.signal.aborted) setState({ key, ...result });
      } catch (error) {
        if (!controller.signal.aborted) setState({ key, error: journalError(error) });
      }
    }
    load();
    return () => controller.abort();
  }, [path, key, id, config.endpoint]);

  return <section className="smtp-settings journal-page" aria-labelledby="journal-title">
    <header className="reference-heading"><div><p className="smtp-breadcrumb">Administration / Journaux</p><h1 id="journal-title">{config.title}</h1><p>{config.description}</p></div><button className="journal-button" type="button" disabled={current.loading} onClick={() => setAttempt(value => value + 1)}><RefreshCw size={17} aria-hidden="true" />Actualiser</button></header>
    {id != null && <Link className="journal-back" to={`${config.route}${query ? `?${query}` : ''}`}><ArrowLeft size={17} aria-hidden="true" />Retour au journal</Link>}
    {current.loading ? <p className="smtp-message" role="status">Chargement du journal…</p> : current.error ? <div className="smtp-message smtp-error" role="alert"><p>{current.error}</p><button className="journal-button" type="button" onClick={() => setAttempt(value => value + 1)}>Réessayer</button></div> : current.entry ? <JournalDetail entry={current.entry} kind={kind} config={config} /> : <div className="access-card journal-list">
      <div className="journal-list-heading"><Icon size={21} aria-hidden="true" /><h2>Historique du magasin</h2><span className="access-count">{current.count} entrée{current.count !== 1 ? 's' : ''}</span></div>
      {!current.entries.length ? <p className="access-empty">Aucune entrée dans ce journal.</p> : <div className="journal-table-wrap" tabIndex={0} role="region" aria-label={config.title}><table className="journal-table"><caption className="sr-only">{config.title} — historique du magasin</caption><thead><tr><th scope="col">Date et heure</th><th scope="col">{kind === 'audit' ? 'Utilisateur' : 'Identifiant'}</th><th scope="col">{kind === 'audit' ? 'Action' : 'Résultat'}</th><th scope="col">{kind === 'audit' ? 'Table cible' : 'Appareil'}</th><th scope="col">Adresse IP</th><th scope="col">Détail</th></tr></thead><tbody>{current.entries.map(entry => <tr key={entry.id}>
        <td><time dateTime={entry[config.date]}>{journalDate(entry[config.date])}</time></td><td>{kind === 'audit' ? value(entry.utilisateur_id) : value(entry.identifiant)}</td><td>{kind === 'audit' ? <span className="journal-action">{value(entry.action)}</span> : <Result success={entry.succes} />}</td><td>{value(kind === 'audit' ? entry.table_cible : entry.appareil)}</td><td>{value(entry.adresse_ip)}</td><td><Link className="journal-button" to={`${config.route}/${encodeURIComponent(entry.id)}${query ? `?${query}` : ''}`} aria-label={`Consulter l’entrée ${entry.id}`}><Eye size={17} aria-hidden="true" />Consulter</Link></td>
      </tr>)}</tbody></table></div>}
      <nav className="journal-pagination" aria-label="Pagination du journal"><span>{current.entries.length} entrée{current.entries.length !== 1 ? 's' : ''} affichée{current.entries.length !== 1 ? 's' : ''} sur {current.count}</span><div><button className="journal-button" type="button" disabled={current.previous == null} onClick={() => setSearchParams(current.previous)}><ChevronLeft size={17} aria-hidden="true" />Précédent</button><button className="journal-button" type="button" disabled={current.next == null} onClick={() => setSearchParams(current.next)}>Suivant<ChevronRight size={17} aria-hidden="true" /></button></div></nav>
    </div>}
  </section>;
}

function JournalDetail({ entry, kind, config }) {
  'use no memo';
  const fields = kind === 'audit' ? [['Utilisateur', entry.utilisateur_id], ['Action', entry.action], ['Table cible', entry.table_cible], ['Enregistrement cible', entry.enregistrement_id], ['Adresse IP', entry.adresse_ip], ['Justification', entry.justification]] : [['Utilisateur', entry.utilisateur_id], ['Identifiant', entry.identifiant], ['Adresse IP', entry.adresse_ip], ['Appareil', entry.appareil]];
  return <article className="access-card journal-detail"><div className="journal-list-heading"><h2>Entrée n° {entry.id}</h2>{kind === 'connexions' && <Result success={entry.succes} />}</div><dl className="journal-fields"><div><dt>Date et heure</dt><dd><time dateTime={entry[config.date]}>{journalDate(entry[config.date])}</time></dd></div>{fields.map(([label, content]) => <div key={label}><dt>{label}</dt><dd>{value(content)}</dd></div>)}</dl>{kind === 'audit' && <div className="journal-values">{[['Anciennes valeurs', entry.anciennes_valeurs], ['Nouvelles valeurs', entry.nouvelles_valeurs]].map(([label, content]) => <section key={label}><h3>{label}</h3><pre>{journalValues(content)}</pre></section>)}</div>}</article>;
}
