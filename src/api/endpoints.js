// Contrat provisoire à aligner avec le futur backend.
export const endpoints = {
  produits: '/produits/',
  campagnes: '/campagnes/',
  journalAudit: '/journal-audit/',
  journalConnexions: '/journal-connexions/',
  users: '/compte/users/',
  roles: '/roles/',
  permissions: '/permissions/',
  permissionModules: '/permissions/modules/',
  regions: '/regions/',
  departements: '/departements/',
  communes: '/communes/',
  magasinProfile: '/magasins/profil/',
  smtp: { read: '/smtp', update: '/smtp/' },
  auth: {
    login: '/auth/login',
    me: '/auth/me/',
    logout: '/auth/logout',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
  },
};
