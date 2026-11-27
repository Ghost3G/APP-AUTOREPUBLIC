export const A4_CSS = `
@page { size: A4 portrait; margin: 0; }
.a4-sheet {
  width: 210mm;
  min-height: 297mm;
  box-sizing: border-box;
  margin: 0 auto;
  background: #ffffff;
  color: #10233f;
  font-family: Outfit, "Segoe UI", sans-serif;
  display: flex;
  flex-direction: column;
}
.a4-top {
  height: 7px;
  background: linear-gradient(90deg, #082B5C 0 16%, #F5C400 16% 84%, #082B5C 84%);
}
.a4-head {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 16px 20px 18px;
  background: #082B5C;
  color: #ffffff;
}
.a4-brand { display: flex; gap: 14px; align-items: flex-start; min-width: 0; }
.a4-logo { height: 54px; width: auto; max-width: 190px; background: #fff; border-radius: 8px; padding: 5px 8px; object-fit: contain; }
.a4-brand p { margin: 3px 0 0; font-size: 11px; line-height: 1.45; color: #d5e4f5; }
.a4-brand strong { font-size: 13px; letter-spacing: .14em; }
.a4-doc { text-align: right; min-width: 168px; }
.a4-kicker { margin: 0; color: #F5C400; letter-spacing: .22em; font-size: 10px; font-weight: 700; text-transform: uppercase; }
.a4-title { margin: 2px 0 0; font-size: 30px; line-height: 1; letter-spacing: -.03em; font-weight: 800; color: #fff; }
.a4-meta { margin-top: 10px; display: inline-block; text-align: left; background: rgba(255,255,255,.08); border: 1px solid rgba(245,196,0,.5); border-radius: 10px; padding: 8px 12px; font-size: 11px; }
.a4-meta b { display: block; margin-top: 2px; font-size: 13px; }
.a4-body { padding: 16px 20px 12px; flex: 1; }
.a4-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.a4-card { border: 1px solid #e4edf6; border-left: 4px solid #F5C400; border-radius: 12px; padding: 10px 12px; background: #f6f9fc; }
.a4-card h3 { margin: 0 0 6px; font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: #0C4A8A; }
.a4-card p { margin: 0; font-size: 13px; line-height: 1.4; }
.a4-card .muted { color: #5b6b80; font-size: 11px; margin-top: 3px; }
.a4-table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
.a4-table th { background: #082B5C; color: #fff; text-align: left; padding: 8px 10px; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; }
.a4-table td { padding: 7px 10px; border-bottom: 1px solid #e7eef6; vertical-align: top; }
.a4-table tr:nth-child(even) td { background: #f7fafc; }
.a4-table .num { text-align: right; white-space: nowrap; }
.a4-total { margin-left: auto; width: 230px; margin-top: 12px; border: 1px solid #e4edf6; border-radius: 12px; overflow: hidden; }
.a4-row { display: flex; justify-content: space-between; gap: 12px; padding: 7px 12px; font-size: 12px; background: #f7fafc; }
.a4-row + .a4-row { border-top: 1px solid #e7eef6; }
.a4-grand { background: #082B5C; color: #fff; font-weight: 800; font-size: 14px; }
.a4-grand b { color: #F5C400; }
.a4-note { margin-top: 16px; font-size: 11px; color: #5b6b80; text-align: center; }
.a4-foot { margin-top: auto; background: #082B5C; color: #d5e4f5; text-align: center; padding: 10px 20px 12px; font-size: 10px; line-height: 1.5; }
.a4-foot strong { color: #F5C400; letter-spacing: .12em; }
.a4-views { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.a4-views figure { margin: 0; width: 120px; }
.a4-views figcaption { text-align: center; font-size: 10px; color: #5b6b80; }
@media print {
  html, body { background: #fff !important; }
  body * { visibility: hidden !important; }
  [data-a4-print], [data-a4-print] * { visibility: visible !important; }
  [data-a4-print] {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 210mm !important;
    min-height: 297mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
`;

export function openA4Window(title: string, bodyHtml: string) {
  const popup = window.open('', '_blank', 'noopener,noreferrer,width=900,height=1100');
  if (!popup) return;
  const logo = `${window.location.origin}/logo.png`;
  popup.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${title}</title><style>${A4_CSS}</style></head><body>${bodyHtml.replaceAll('__LOGO__', logo)}</body></html>`);
  popup.document.close();
  popup.onload = () => {
    popup.focus();
    popup.print();
  };
}
