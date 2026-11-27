export const VAT_RATE = 0.16;

export type InvoiceDocType = 'facture' | 'proforma';
export type InvoiceSite = 'showroom' | 'garage_limete' | 'garage_gombe' | 'garage_lubumbashi' | 'garage_kolwezi';

export type InvoiceRecord = {
  id: number;
  reference: string;
  client: string;
  amount: number;
  status: string;
  date: string;
  doc_type?: InvoiceDocType | null;
  site?: InvoiceSite | 'garage' | null;
  description?: string | null;
  lines?: string | null;
  currency?: string | null;
};

export function normalizeInvoiceDocType(value?: string | null): InvoiceDocType {
  return value === 'proforma' ? 'proforma' : 'facture';
}

export function normalizeInvoiceSite(value?: string | null): string {
  if (value && /^site_[a-z0-9_]+$/.test(value)) return value;
  if (value === 'garage_lubumbashi') return 'garage_lubumbashi';
  if (value === 'garage_kolwezi') return 'garage_kolwezi';
  if (value === 'garage_gombe') return 'garage_gombe';
  if (value === 'garage_limete' || value === 'garage') return 'garage_limete';
  return 'showroom';
}

/** Format papier A4 (portrait) */
export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const A4_MARGIN_MM = 12;
export const A4_CONTENT_WIDTH_MM = A4_WIDTH_MM - A4_MARGIN_MM * 2;
export const A4_CONTENT_HEIGHT_MM = A4_HEIGHT_MM - A4_MARGIN_MM * 2;

export type InvoiceAmounts = {
  ht: number;
  tva: number;
  ttc: number;
};

/** Montant TTC connu → décomposition HT / TVA */
export function computeInvoiceAmounts(ttc: number): InvoiceAmounts {
  const ht = ttc / (1 + VAT_RATE);
  const tva = ttc - ht;
  return { ht, tva, ttc };
}

export function formatInvoiceMoney(amount: number, currency = 'USD'): string {
  const formatted = amount.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency === 'EUR') return `${formatted} €`;
  if (currency === 'CDF') return `${formatted} FC`;
  return `${formatted} $`;
}

export async function downloadElementAsPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const html2canvas = (await import('html2canvas')).default;
  const { jsPDF } = await import('jspdf');

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    width: element.scrollWidth,
    height: element.scrollHeight,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const imgWidthMm = A4_WIDTH_MM;
  const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;
  let y = 0;
  let heightLeft = imgHeightMm;

  pdf.addImage(imgData, 'PNG', 0, y, imgWidthMm, imgHeightMm);
  heightLeft -= A4_HEIGHT_MM;

  while (heightLeft > 0) {
    pdf.addPage();
    y = -(imgHeightMm - heightLeft);
    pdf.addImage(imgData, 'PNG', 0, y, imgWidthMm, imgHeightMm);
    heightLeft -= A4_HEIGHT_MM;
  }

  pdf.save(filename);
}
