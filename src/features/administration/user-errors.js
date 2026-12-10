function messageText(value, depth = 0) {
  if (depth > 4) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(item => messageText(item, depth + 1)).filter(Boolean).join(' ');
  if (value && typeof value === 'object') return Object.values(value).map(item => messageText(item, depth + 1)).filter(Boolean).join(' ');
  return '';
}

export function userFieldErrors(error, keys) {
  if (![400, 409, 422].includes(error.response?.status)) return {};
  const data = error.response?.data;
  const source = data?.errors && typeof data.errors === 'object' ? data.errors : data;
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  return Object.fromEntries(keys.map(key => [key, messageText(source[key])]).filter(([, message]) => message));
}

export function creationError(error, fieldKeys = []) {
  const status = error.response?.status;
  if (!error.response) return 'Connexion au serveur impossible. Vérifiez votre connexion et réessayez.';
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous pour créer un compte.';
  if (status === 403) return 'Vous n’avez pas les droits nécessaires pour créer un utilisateur.';
  if (status === 429) return 'Trop de demandes. Réessayez plus tard.';
  if (status >= 500) return `Le serveur a rencontré une erreur pendant la création du compte (HTTP ${status}).`;
  if (status === 404) return 'Le service de création des utilisateurs est introuvable (HTTP 404).';
  if (status === 405) return 'Le serveur refuse la création sur cette adresse (HTTP 405).';
  const data = error.response.data;
  if (status >= 400 && status < 500) {
    const source = data?.errors && typeof data.errors === 'object' ? data.errors : data;
    const general = messageText(data?.detail) || messageText(data?.message) || messageText(data?.non_field_errors) || messageText(data?.error) || messageText(source?.non_field_errors);
    const other = source && typeof source === 'object' && !Array.isArray(source)
      ? Object.entries(source).filter(([key]) => !fieldKeys.includes(key) && !['detail', 'message', 'non_field_errors', 'error', 'errors', 'code', 'status'].includes(key)).map(([key, value]) => { const text = messageText(value); return text ? `${key} : ${text}` : ''; }).filter(Boolean).join(' ')
      : messageText(source);
    const message = [general, other].filter(Boolean).join(' ');
    if (message) return message;
    if (fieldKeys.length) return 'Vérifiez les champs indiqués ci-dessous.';
  }
  return `Impossible de créer le compte : réponse inattendue du serveur (HTTP ${status}).`;
}
