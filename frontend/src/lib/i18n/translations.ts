export type Locale = 'fr' | 'en' | 'ar';

export type TranslationTree = {
  common: {
    save: string;
    saved: string;
    cancel: string;
    loading: string;
    admin: string;
  };
  nav: {
    dashboard: string;
    clients: string;
    showroom: string;
    vehicles: string;
    sales: string;
    reservations: string;
    documents: string;
    expenses: string;
    garage: string;
    garageLimete: string;
    garageGombe: string;
    garageLubumbashi: string;
    garageKolwezi: string;
    vehicleIntake: string;
    appointments: string;
    technicians: string;
    stock: string;
    billing: string;
    finances: string;
    dailyExpenses: string;
    imports: string;
    transfers: string;
    reports: string;
    users: string;
    settings: string;
    logout: string;
    sites: string;
    catalogue: string;
    boutique: string;
    shopSales: string;
    staff: string;
    attendance: string;
    mail: string;
    debts: string;
    receipts: string;
    journal: string;
    exploitation: string;
  };
  pages: {
    dashboard: { title: string; subtitle: string };
    clients: { title: string; subtitle: string };
    showroom: { title: string; subtitle: string };
    garage: { title: string; subtitle: string };
    rendezvous: { title: string; subtitle: string };
    techniciens: { title: string; subtitle: string };
    stock: { title: string; subtitle: string };
    facturation: { title: string; subtitle: string };
    caisse: { title: string; subtitle: string };
    importations: { title: string; subtitle: string };
    transfers: { title: string; subtitle: string };
    rapports: { title: string; subtitle: string };
    depenses: { title: string; subtitle: string };
    users: { title: string; subtitle: string };
    parametres: { title: string; subtitle: string };
  };
  settings: {
    appearance: string;
    activeTheme: string;
    themeLight: string;
    themeLightDesc: string;
    themeDark: string;
    themeDarkDesc: string;
    themeSystem: string;
    themeSystemDesc: string;
    language: string;
    languageDesc: string;
    langFr: string;
    langEn: string;
    langAr: string;
    personalization: string;
    personalizationDesc: string;
    density: string;
    densityComfortable: string;
    densityComfortableDesc: string;
    densityCompact: string;
    densityCompactDesc: string;
    sidebar: string;
    sidebarExpanded: string;
    sidebarCollapsed: string;
    defaultSite: string;
    defaultSiteShowroom: string;
    defaultSiteLimete: string;
    defaultSiteGombe: string;
    company: string;
    companyName: string;
    companyLegal: string;
    rccm: string;
    idNat: string;
    impotNumber: string;
    timezone: string;
    currency: string;
    notifications: string;
    notificationsEnable: string;
    locations: string;
    showroomAddress: string;
    garageLimeteAddress: string;
    garageGombeAddress: string;
    saveSettings: string;
    profileNote: string;
  };
  shell: {
    showroom: string;
    garage: string;
    markAllRead: string;
    noNotifications: string;
  };
};

export const translations: Record<Locale, TranslationTree> = {
  fr: {
    common: { save: 'Enregistrer', saved: 'Enregistré !', cancel: 'Annuler', loading: 'Chargement...', admin: 'Administrateur' },
    nav: {
      dashboard: 'Tableau de bord',
      clients: 'Clients',
      showroom: 'Showroom',
      vehicles: 'Véhicules',
      sales: 'Ventes',
      reservations: 'Réservations',
      documents: 'Documents',
      expenses: 'Dépenses',
      garage: 'Garage / Atelier',
      garageLimete: 'Limete',
      garageGombe: 'Kimpwanza',
      garageLubumbashi: 'Lubumbashi',
      garageKolwezi: 'Kolwezi',
      vehicleIntake: "Fiche d'entrée",
      appointments: 'Rendez-vous',
      technicians: 'Employés',
      stock: 'Stock pièces',
      billing: 'Devis & Facturation',
      finances: 'Caisse & Finances',
      dailyExpenses: 'Dépenses journalières',
      imports: 'Importation',
      transfers: 'Transferts entre sites',
      reports: 'Rapports',
      users: 'Utilisateurs',
      settings: 'Paramètres',
      logout: 'Déconnexion',
      sites: 'Sites',
      catalogue: 'Catalogue',
      boutique: 'Boutique',
      shopSales: "Ventes d'articles",
      staff: 'Personnel',
      attendance: 'Présences et paie',
      mail: 'Courrier',
      debts: 'Créances',
      receipts: 'Encaissements',
      journal: 'Journal',
      exploitation: 'Exploitation',
    },
    pages: {
      dashboard: { title: 'Tableau de bord', subtitle: "Pièces, pneus, batteries et entretien — AUTO RECHANGE" },
      clients: { title: 'Clients', subtitle: 'Liste et suivi des clients' },
      showroom: { title: 'Showroom', subtitle: 'Véhicules en vente et activité showroom' },
      garage: { title: 'Garage / Atelier', subtitle: 'Suivi des opérations et réparations' },
      rendezvous: { title: 'Rendez-vous', subtitle: 'Agenda des visites et réceptions' },
      techniciens: { title: 'Employés', subtitle: 'Équipe du site et charge de travail' },
      stock: { title: 'Stock pièces', subtitle: 'Inventaire des pièces détachées' },
      facturation: { title: 'Devis & Facturation', subtitle: 'Factures et devis clients' },
      caisse: { title: 'Caisse & Finances', subtitle: 'Encaissements, décaissements et solde' },
      importations: { title: 'Importation', subtitle: 'Suivi des livraisons et arrivages' },
      transfers: { title: 'Transferts entre sites', subtitle: 'Mouvements Showroom ↔ Garage' },
      rapports: { title: 'Rapports financiers', subtitle: 'Performance globale Showroom et Garage' },
      depenses: { title: 'Dépenses journalières', subtitle: 'Déduites des entrées Showroom et Garage' },
      users: { title: 'Utilisateurs', subtitle: 'Comptes, rôles et accès' },
      parametres: { title: 'Paramètres', subtitle: 'Langue, affichage et préférences personnelles' },
    },
    settings: {
      appearance: 'Apparence',
      activeTheme: 'Mode actif',
      themeLight: 'Clair',
      themeLightDesc: 'Interface lumineuse',
      themeDark: 'Sombre',
      themeDarkDesc: 'Confort visuel faible luminosité',
      themeSystem: 'Système',
      themeSystemDesc: "Suit les préférences de l'appareil",
      language: 'Langue',
      languageDesc: "Choisissez la langue de l'interface",
      langFr: 'Français',
      langEn: 'English',
      langAr: 'العربية',
      personalization: 'Personnalisation',
      personalizationDesc: 'Préférences enregistrées pour votre compte',
      density: 'Densité de l’interface',
      densityComfortable: 'Confortable',
      densityComfortableDesc: 'Espacement standard, plus aéré',
      densityCompact: 'Compact',
      densityCompactDesc: 'Plus d’informations à l’écran',
      sidebar: 'Menu latéral',
      sidebarExpanded: 'Ouvert par défaut',
      sidebarCollapsed: 'Réduit par défaut',
      defaultSite: 'Site par défaut',
      defaultSiteShowroom: 'Showroom',
      defaultSiteLimete: 'Limete',
      defaultSiteGombe: 'Kimpwanza',
      company: 'Entreprise',
      companyName: "Nom de l'entreprise",
      companyLegal: 'Informations légales (factures & documents)',
      rccm: 'RCCM',
      idNat: 'ID. NAT.',
      impotNumber: 'N° IMPOT',
      timezone: 'Fuseau horaire',
      currency: 'Devise',
      notifications: 'Notifications',
      notificationsEnable: 'Activer les notifications',
      locations: 'Sites',
      showroomAddress: '835, Av. du Marché, Gombe, Kinshasa',
      garageLimeteAddress: '740, 14e Rue, Limete, Kinshasa',
      garageGombeAddress: '95, Av. de la Victoire, Kimpwanza, Kinshasa',
      saveSettings: 'Enregistrer les paramètres',
      profileNote: 'Ces réglages sont liés à votre compte et restaurés à chaque connexion.',
    },
    shell: {
      showroom: 'Gombe',
      garage: 'Garage',
      markAllRead: 'Tout marquer comme lu',
      noNotifications: 'Aucune notification',
    },
  },
  en: {
    common: { save: 'Save', saved: 'Saved!', cancel: 'Cancel', loading: 'Loading...', admin: 'Administrator' },
    nav: {
      dashboard: 'Dashboard',
      clients: 'Clients',
      showroom: 'Showroom',
      vehicles: 'Vehicles',
      sales: 'Sales',
      reservations: 'Reservations',
      documents: 'Documents',
      expenses: 'Expenses',
      garage: 'Garage / Workshop',
      garageLimete: 'Limete',
      garageGombe: 'Kimpwanza',
      garageLubumbashi: 'Lubumbashi',
      garageKolwezi: 'Kolwezi',
      vehicleIntake: 'Vehicle intake',
      appointments: 'Appointments',
      technicians: 'Employees',
      stock: 'Parts stock',
      billing: 'Quotes & Billing',
      finances: 'Cash & Finance',
      dailyExpenses: 'Daily expenses',
      imports: 'Imports',
      transfers: 'Inter-site transfers',
      reports: 'Reports',
      users: 'Users',
      settings: 'Settings',
      logout: 'Log out',
      sites: 'Sites',
      catalogue: 'Catalog',
      boutique: 'Shop',
      shopSales: 'Item sales',
      staff: 'Staff',
      attendance: 'Attendance and payroll',
      mail: 'Mail',
      debts: 'Receivables',
      receipts: 'Receipts',
      journal: 'Activity log',
      exploitation: 'Operations',
    },
    pages: {
      dashboard: { title: 'Dashboard', subtitle: 'Parts, tyres, batteries and service — AUTO RECHANGE' },
      clients: { title: 'Clients', subtitle: 'Client list and follow-up' },
      showroom: { title: 'Showroom', subtitle: 'Vehicles for sale and showroom activity' },
      garage: { title: 'Garage / Workshop', subtitle: 'Operations and repairs tracking' },
      rendezvous: { title: 'Appointments', subtitle: 'Visits and reception schedule' },
      techniciens: { title: 'Employees', subtitle: 'Site team and workload' },
      stock: { title: 'Parts stock', subtitle: 'Spare parts inventory' },
      facturation: { title: 'Quotes & Billing', subtitle: 'Invoices and client quotes' },
      caisse: { title: 'Cash & Finance', subtitle: 'Receipts, payments and balance' },
      importations: { title: 'Imports', subtitle: 'Deliveries and arrivals tracking' },
      transfers: { title: 'Inter-site transfers', subtitle: 'Showroom ↔ Garage movements' },
      rapports: { title: 'Financial reports', subtitle: 'Overall Showroom and Garage performance' },
      depenses: { title: 'Daily expenses', subtitle: 'Deducted from Showroom and Garage revenue' },
      users: { title: 'Users', subtitle: 'Accounts, roles and access' },
      parametres: { title: 'Settings', subtitle: 'Language, display and personal preferences' },
    },
    settings: {
      appearance: 'Appearance',
      activeTheme: 'Active mode',
      themeLight: 'Light',
      themeLightDesc: 'Bright interface',
      themeDark: 'Dark',
      themeDarkDesc: 'Low-light comfort',
      themeSystem: 'System',
      themeSystemDesc: 'Follows device preferences',
      language: 'Language',
      languageDesc: 'Choose interface language',
      langFr: 'Français',
      langEn: 'English',
      langAr: 'العربية',
      personalization: 'Personalization',
      personalizationDesc: 'Preferences saved for your account',
      density: 'Interface density',
      densityComfortable: 'Comfortable',
      densityComfortableDesc: 'Standard spacing, more airy',
      densityCompact: 'Compact',
      densityCompactDesc: 'More information on screen',
      sidebar: 'Sidebar menu',
      sidebarExpanded: 'Open by default',
      sidebarCollapsed: 'Collapsed by default',
      defaultSite: 'Default site',
      defaultSiteShowroom: 'Showroom',
      defaultSiteLimete: 'Limete',
      defaultSiteGombe: 'Kimpwanza',
      company: 'Company',
      companyName: 'Company name',
      companyLegal: 'Legal information (invoices & documents)',
      rccm: 'RCCM',
      idNat: 'ID. NAT.',
      impotNumber: 'Tax ID',
      timezone: 'Timezone',
      currency: 'Currency',
      notifications: 'Notifications',
      notificationsEnable: 'Enable notifications',
      locations: 'Locations',
      showroomAddress: '835, Av. du Marché, Gombe, Kinshasa',
      garageLimeteAddress: '740, 14e Rue, Limete, Kinshasa',
      garageGombeAddress: '95, Av. de la Victoire, Kimpwanza, Kinshasa',
      saveSettings: 'Save settings',
      profileNote: 'These settings are linked to your account and restored on each login.',
    },
    shell: {
      showroom: 'Gombe',
      garage: 'Garage',
      markAllRead: 'Mark all as read',
      noNotifications: 'No notifications',
    },
  },
  ar: {
    common: { save: 'حفظ', saved: 'تم الحفظ!', cancel: 'إلغاء', loading: 'جاري التحميل...', admin: 'مسؤول' },
    nav: {
      dashboard: 'لوحة التحكم',
      clients: 'العملاء',
      showroom: 'صالة العرض',
      vehicles: 'المركبات',
      sales: 'المبيعات',
      reservations: 'الحجوزات',
      documents: 'المستندات',
      expenses: 'المصاريف',
      garage: 'الكراج / الورشة',
      garageLimete: 'Limete',
      garageGombe: 'Kimpwanza',
      garageLubumbashi: 'Lubumbashi',
      garageKolwezi: 'Kolwezi',
      vehicleIntake: 'إدخال مركبة',
      appointments: 'المواعيد',
      technicians: 'الموظفون',
      stock: 'مخزون القطع',
      billing: 'عروض الأسعار والفوترة',
      finances: 'الصندوق والمالية',
      dailyExpenses: 'المصاريف اليومية',
      imports: 'الاستيراد',
      transfers: 'التحويلات بين المواقع',
      reports: 'التقارير',
      users: 'المستخدمون',
      settings: 'الإعدادات',
      logout: 'تسجيل الخروج',
      sites: 'المواقع',
      catalogue: 'الكتالوج',
      boutique: 'المتجر',
      shopSales: 'مبيعات المواد',
      staff: 'الموظفون',
      attendance: 'الحضور والرواتب',
      mail: 'البريد',
      debts: 'الديون',
      receipts: 'المقبوضات',
      journal: 'السجل',
      exploitation: 'التشغيل',
    },
    pages: {
      dashboard: { title: 'لوحة التحكم', subtitle: 'قطع الغيار والإطارات والبطاريات والصيانة — AUTO RECHANGE' },
      clients: { title: 'العملاء', subtitle: 'قائمة العملاء والمتابعة' },
      showroom: { title: 'صالة العرض', subtitle: 'المركبات المعروضة والنشاط' },
      garage: { title: 'الكراج / الورشة', subtitle: 'متابعة العمليات والإصلاحات' },
      rendezvous: { title: 'المواعيد', subtitle: 'جدول الزيارات والاستقبال' },
      techniciens: { title: 'الموظفون', subtitle: 'فريق الموقع وحجم العمل' },
      stock: { title: 'مخزون القطع', subtitle: 'مخزون قطع الغيار' },
      facturation: { title: 'عروض الأسعار والفوترة', subtitle: 'الفواتير وعروض العملاء' },
      caisse: { title: 'الصندوق والمالية', subtitle: 'الإيرادات والمدفوعات والرصيد' },
      importations: { title: 'الاستيراد', subtitle: 'متابعة التسليمات والوصول' },
      transfers: { title: 'التحويلات بين المواقع', subtitle: 'حركات صالة العرض ↔ الكراج' },
      rapports: { title: 'التقارير المالية', subtitle: 'الأداء العام لصالة العرض والكراج' },
      depenses: { title: 'المصاريف اليومية', subtitle: 'مخصومة من إيرادات كل موقع' },
      users: { title: 'المستخدمون', subtitle: 'الحسابات والأدوار والصلاحيات' },
      parametres: { title: 'الإعدادات', subtitle: 'اللغة والعرض والتفضيلات الشخصية' },
    },
    settings: {
      appearance: 'المظهر',
      activeTheme: 'الوضع النشط',
      themeLight: 'فاتح',
      themeLightDesc: 'واجهة مشرقة',
      themeDark: 'داكن',
      themeDarkDesc: 'راحة في الإضاءة المنخفضة',
      themeSystem: 'النظام',
      themeSystemDesc: 'يتبع إعدادات الجهاز',
      language: 'اللغة',
      languageDesc: 'اختر لغة الواجهة',
      langFr: 'Français',
      langEn: 'English',
      langAr: 'العربية',
      personalization: 'التخصيص',
      personalizationDesc: 'تفضيلات محفوظة لحسابك',
      density: 'كثافة الواجهة',
      densityComfortable: 'مريح',
      densityComfortableDesc: 'مسافات قياسية، أكثر اتساعاً',
      densityCompact: 'مضغوط',
      densityCompactDesc: 'مزيد من المعلومات على الشاشة',
      sidebar: 'القائمة الجانبية',
      sidebarExpanded: 'مفتوحة افتراضياً',
      sidebarCollapsed: 'مصغرة افتراضياً',
      defaultSite: 'الموقع الافتراضي',
      defaultSiteShowroom: 'صالة العرض',
      defaultSiteLimete: 'كراج Limete',
      defaultSiteGombe: 'كراج Gombe',
      company: 'الشركة',
      companyName: 'اسم الشركة',
      companyLegal: 'المعلومات القانونية (الفواتير والمستندات)',
      rccm: 'RCCM',
      idNat: 'ID. NAT.',
      impotNumber: 'رقم الضريبة',
      timezone: 'المنطقة الزمنية',
      currency: 'العملة',
      notifications: 'الإشعارات',
      notificationsEnable: 'تفعيل الإشعارات',
      locations: 'المواقع',
      showroomAddress: '835, Av. du Marché, Gombe, Kinshasa',
      garageLimeteAddress: '740, 14e Rue, Limete, Kinshasa',
      garageGombeAddress: '95, Av. de la Victoire, Kimpwanza, Kinshasa',
      saveSettings: 'حفظ الإعدادات',
      profileNote: 'هذه الإعدادات مرتبطة بحسابك وتُستعاد عند كل تسجيل دخول.',
    },
    shell: {
      showroom: 'Gombe',
      garage: 'الكراج',
      markAllRead: 'تحديد الكل كمقروء',
      noNotifications: 'لا توجد إشعارات',
    },
  },
};

export function isLocale(value: string): value is Locale {
  return value === 'fr' || value === 'en' || value === 'ar';
}

export function localeDirection(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function localeDateLocale(locale: Locale): string {
  if (locale === 'ar') return 'ar-EG';
  if (locale === 'en') return 'en-US';
  return 'fr-FR';
}
