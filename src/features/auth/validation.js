// Conserver le format d’adresse accepté par les formulaires de connexion et de récupération.
export const emailRules = {
  setValueAs: value => value.trim(),
  validate: value => /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/.test(value)
    || 'Saisissez une adresse e-mail valide.',
};

export const loginPasswordRules = { required: 'Saisissez votre mot de passe.' };

export const newPasswordRules = {
  validate: value => value.length >= 8 || 'Utilisez au moins 8 caractères.',
  deps: 'password_confirmation',
};

export const confirmationRules = {
  required: 'Confirmez votre mot de passe.',
  validate: (value, values) => value === values.password || 'Les mots de passe ne correspondent pas.',
};
