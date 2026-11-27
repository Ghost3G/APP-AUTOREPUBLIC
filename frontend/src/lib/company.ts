/** Informations officielles AUTO RECHANGE */
export const OFFICIAL_COMPANY = {
  companyName: 'AUTO RECHANGE',
  city: '835, avenue du Marché, Gombe, Kinshasa',
  email: 'kinshasa@auto-rechange.com',
  phone: '+243 999 929 722',
  rccm: '',
  idNat: '',
  impotNumber: '',
} as const;

export type CompanyLegalInfo = {
  companyName: string;
  city: string;
  email: string;
  phone: string;
  rccm: string;
  idNat: string;
  impotNumber: string;
};

export const defaultCompanyLegal: CompanyLegalInfo = { ...OFFICIAL_COMPANY };

/** Libellés légaux formatés pour factures / PDF */
export function formatCompanyLegalLines(info: CompanyLegalInfo): string[] {
  return [
    info.rccm ? `RCCM : ${info.rccm}` : '',
    info.idNat ? `ID. NAT. : ${info.idNat}` : '',
    info.impotNumber ? `N° IMPOT : ${info.impotNumber}` : '',
  ].filter(Boolean);
}

export function formatCompanyLegalFooter(info: CompanyLegalInfo): string {
  return [info.companyName, ...formatCompanyLegalLines(info)].join(' · ');
}

/** Lecture depuis localStorage (préférences / ar_app_settings) */
export function readCompanyLegalInfo(): CompanyLegalInfo {
  if (typeof window === 'undefined') return defaultCompanyLegal;

  const fresh = (value: unknown, previous: string, official: string) => {
    const text = String(value ?? '').trim();
    if (!text || text === previous) return official;
    return text;
  };
  const merge = (raw: Record<string, unknown>): CompanyLegalInfo => ({
    companyName: fresh(raw.companyName, 'AUTO REPUBLIC', OFFICIAL_COMPANY.companyName),
    city: fresh(raw.city, 'Kinshasa, RDC', OFFICIAL_COMPANY.city),
    email: fresh(raw.email, 'contact@autorepublic.com', OFFICIAL_COMPANY.email),
    phone: fresh(raw.phone, '+243 000 000 000', OFFICIAL_COMPANY.phone),
    rccm: fresh(raw.rccm, 'CD/KNG/RCCM/24-B-00915', OFFICIAL_COMPANY.rccm),
    idNat: fresh(raw.idNat, '01-F4300-N56295F', OFFICIAL_COMPANY.idNat),
    impotNumber: fresh(raw.impotNumber, 'A220513H', OFFICIAL_COMPANY.impotNumber),
  });

  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('ar_user_prefs_'));
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (raw) return merge(JSON.parse(raw));
    }
    const legacy = localStorage.getItem('ar_app_settings');
    if (legacy) return merge(JSON.parse(legacy));
  } catch {
    // ignore
  }

  return defaultCompanyLegal;
}
