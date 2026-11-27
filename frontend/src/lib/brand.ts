export const BRAND = {
  name: 'AUTO RECHANGE',
  appName: 'AUTO RECHANGE',
  founded: 1989,
  sector: 'Automobile et pièces de rechange',
  country: 'République démocratique du Congo',
  email: 'kinshasa@auto-rechange.com',
  website: 'https://auto-rechange.com',
  websiteLabel: 'auto-rechange.com',
  phone: '+243 999 929 722',
  secondaryPhone: '+243 999 982 717',
} as const;

export const BRANCHES = [
  { name: 'Gombe', address: '835, Av. du Marché', city: 'Kinshasa', phone: '+243 999 929 722' },
  { name: 'Kimpwanza', address: '95, Av. de la Victoire', city: 'Kinshasa', phone: '+243 997 656 565' },
  { name: 'Limete', address: '740, 14e Rue', city: 'Kinshasa', phone: '+243 992 303 030' },
  { name: 'Lubumbashi', address: 'Av. Mzee Laurent-Désiré Kabila 20', city: 'Lubumbashi', phone: '+243 999 982 717' },
  { name: 'Kolwezi', address: 'Av. Mzee Laurent-Désiré Kabila 2259', city: 'Kolwezi', phone: '+243 998 169 999' },
] as const;

export const SERVICES = [
  'Pièces automobiles',
  'Pneumatiques',
  'Batteries',
  'Entretien automobile',
] as const;

export const DISTRIBUTED_BRANDS = [
  'Champion',
  'Dunlop',
  'Bridgestone',
  'Aufine',
  'Maxxis',
  'Toyo Tires',
  'Nexen',
  'Goalstar',
] as const;
