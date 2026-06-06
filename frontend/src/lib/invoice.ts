export const VAT_RATE = 0.16;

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
