// Codes shared by every store. Keep the codes enforced by the API unchanged.
const crud = ['view', 'create', 'edit', 'delete'];
const definitions = [
  ['journal_audit', 'Journal d’audit', ['view']],
  ['journal_connexions', 'Journal de connexion', ['view']],
  ['dashboard', 'Tableau de bord', ['view']],
  ['products', 'Produits', crud],
  ['prices', 'Prix des campagnes', crud],
  ['campaigns', 'Campagnes', crud],
  ['planteurs', 'Planteurs et fournisseurs', crud],
  ['achats', 'Achats et pesées', [...crud, 'weigh']],
  ['stocks', 'Stocks et magasins', [...crud, 'transfer', 'inventory']],
  ['finances', 'Finances', [...crud, 'pay']],
  ['livraisons', 'Livraisons et ventes', [...crud, 'dispatch', 'receive']],
  ['rapports', 'Rapports', ['view', 'export', 'print']],
  ['production', 'Production agricole', [...crud, 'harvest']],
  ['prix', 'Prix et financements', [...crud, 'finance']],
  ['settings', 'Configuration', ['view', 'edit']],
  ['store', 'Profil du magasin', ['view', 'edit']],
  ['accounts', 'Comptes utilisateurs', ['view', 'create', 'edit', 'delete']],
  ['roles', 'Rôles et permissions', crud],
  ['permissions', 'Modules et actions', crud],
  ['profile', 'Mon profil', ['view', 'edit']],
];
const labels = { view: 'Consulter', create: 'Créer', edit: 'Modifier', delete: 'Supprimer', close: 'Clôturer', weigh: 'Enregistrer une pesée', transfer: 'Transférer', inventory: 'Faire un inventaire', pay: 'Enregistrer un paiement', dispatch: 'Expédier', receive: 'Réceptionner', export: 'Exporter', print: 'Imprimer', harvest: 'Enregistrer une récolte', finance: 'Enregistrer un financement' };

export const applicationModules = definitions.map(([module, libelle, actions]) => ({
  module,
  libelle,
  actions: actions.map(action => ({ module, code: `${module}.${action}`, libelle: `${labels[action]} — ${libelle}` })),
}));
