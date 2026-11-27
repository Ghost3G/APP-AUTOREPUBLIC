'use client';

import { useUi } from '@/src/lib/i18n/ui';
import { openA4Window } from '@/src/lib/a4Document';
import { apiFetch } from '@/src/lib/api';
import DashboardShell from '@/components/dashboard/Shell';
import { useToast } from '@/components/ui/Toast';
import { useRouter } from 'next/navigation';
import { FormEvent, MouseEvent, useEffect, useMemo, useRef, useState } from 'react';

const DAMAGE = [
  { id: 'choc', label: 'Choc / bosse', color: '#d11a2a' },
  { id: 'rayure', label: 'Rayure', color: '#e08a00' },
  { id: 'eclat', label: 'Éclat / fissure', color: '#2563eb' },
  { id: 'peinture', label: 'Peinture / rouille', color: '#7c3aed' },
  { id: 'casse', label: 'Cassé / manquant', color: '#111111' },
] as const;

const VIEWS = [
  { id: 'dessus', label: 'Dessus' },
  { id: 'gauche', label: 'Côté gauche' },
  { id: 'droite', label: 'Côté droit' },
  { id: 'avant', label: 'Avant' },
  { id: 'arriere', label: 'Arrière' },
] as const;

const BODY: { title: string; items: [string, string][] }[] = [
  {
    title: 'Portes',
    items: [
      ['porte_avg', 'Porte avant gauche'],
      ['porte_avd', 'Porte avant droite'],
      ['porte_arg', 'Porte arrière gauche'],
      ['porte_ard', 'Porte arrière droite'],
    ],
  },
  {
    title: 'Autres éléments',
    items: [
      ['capot', 'Capot'],
      ['coffre', 'Coffre / hayon'],
      ['aile_avg', 'Aile avant gauche'],
      ['aile_avd', 'Aile avant droite'],
      ['aile_arg', 'Aile arrière gauche'],
      ['aile_ard', 'Aile arrière droite'],
      ['pc_av', 'Pare-chocs avant'],
      ['pc_ar', 'Pare-chocs arrière'],
      ['retro_g', 'Rétroviseur gauche'],
      ['retro_d', 'Rétroviseur droit'],
      ['phare_g', 'Phare gauche'],
      ['phare_d', 'Phare droit'],
      ['feu_g', 'Feu arrière gauche'],
      ['feu_d', 'Feu arrière droit'],
      ['parebrise', 'Pare-brise'],
      ['lunette', 'Lunette arrière'],
      ['vitres', 'Vitres latérales'],
      ['toit', 'Toit'],
      ['bas_g', 'Bas de caisse gauche'],
      ['bas_d', 'Bas de caisse droit'],
      ['pneus', 'Jantes et pneus'],
    ],
  },
];

const BODY_ITEMS = BODY.flatMap((group) => group.items);

const ITEMS: [string, string][] = [
  ['cric', 'Cric'],
  ['cle_roues', 'Clé de roues'],
  ['roue_secours', 'Roue de secours'],
  ['triangle', 'Triangle de signalisation'],
  ['extincteur', 'Extincteur'],
  ['trousse', 'Trousse à pharmacie'],
  ['outils', 'Trousse à outils'],
  ['tapis', 'Tapis de sol'],
  ['double_cle', 'Double de clé'],
  ['cle_antivol', "Clé d'écrou antivol"],
  ['carte_grise', 'Carte grise / documents'],
  ['autoradio', 'Autoradio / écran'],
  ['manuel', "Manuel / carnet d'entretien"],
];

const BRANDS = ['Toyota', 'Hyundai', 'Kia', 'Nissan', 'Mitsubishi', 'Mercedes-Benz', 'BMW', 'Audi', 'Volkswagen', 'Peugeot', 'Renault', 'Ford', 'Honda', 'Suzuki', 'Land Rover', 'Lexus', 'Jetour', 'BYD', 'Baw 212', 'Autre'];

type DamageId = (typeof DAMAGE)[number]['id'];
type ViewId = (typeof VIEWS)[number]['id'];
type Point = { v: ViewId; x: number; y: number; t: DamageId; n: string };
type ItemState = '' | 'p' | 'a';
type BodyState = '' | 'bon' | 'abime' | 'manque';
type Contenu = { i: Record<string, ItemState>; c: Record<string, BodyState>; cles: string; autres: string; par: string };

const SHAPE: Record<ViewId, string> = {
  dessus: `<g><rect x="52" y="12" width="40" height="14" rx="4" stroke="#333" stroke-width="2" fill="#444"/><rect x="208" y="12" width="40" height="14" rx="4" stroke="#333" stroke-width="2" fill="#444"/><rect x="52" y="124" width="40" height="14" rx="4" stroke="#333" stroke-width="2" fill="#444"/><rect x="208" y="124" width="40" height="14" rx="4" stroke="#333" stroke-width="2" fill="#444"/><path d="M18,58 Q18,32 44,29 L92,26 Q112,22 150,22 L205,24 Q250,27 266,38 Q284,50 284,75 Q284,100 266,112 Q250,123 205,126 L150,128 Q112,128 92,124 L44,121 Q18,118 18,92 Z" stroke="#333" stroke-width="2" fill="#f6f6f8"/><path d="M205,38 L232,46 Q238,75 232,104 L205,112 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><path d="M112,40 L96,46 Q90,75 96,104 L112,110 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><rect x="112" y="38" width="93" height="74" rx="8" fill="#ececf0" stroke="#333" stroke-width="2"/><line x1="150" y1="40" x2="150" y2="110" stroke="#aaa"/><line x1="176" y1="40" x2="176" y2="110" stroke="#aaa"/><circle cx="270" cy="52" r="5" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="270" cy="98" r="5" fill="#fff" stroke="#333" stroke-width="1.5"/></g>`,
  gauche: `<g><path d="M15,104 L15,84 Q16,76 30,72 L72,66 Q96,40 132,38 L190,38 Q222,40 242,64 L270,70 Q287,74 287,88 L287,104 Z" stroke="#333" stroke-width="2" fill="#f6f6f8"/><path d="M100,64 Q112,48 134,46 L150,46 L150,64 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><path d="M158,46 L188,46 Q208,48 222,64 L158,64 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><line x1="154" y1="46" x2="154" y2="104" stroke="#999"/><rect x="268" y="82" width="12" height="7" rx="2" fill="#fff" stroke="#333"/><rect x="18" y="82" width="10" height="7" rx="2" fill="#e8b4b4" stroke="#333"/><circle cx="68" cy="106" r="20" stroke="#333" stroke-width="2" fill="#444"/><circle cx="68" cy="106" r="9" fill="#ddd" stroke="#333"/><circle cx="234" cy="106" r="20" stroke="#333" stroke-width="2" fill="#444"/><circle cx="234" cy="106" r="9" fill="#ddd" stroke="#333"/><line x1="4" y1="126" x2="296" y2="126" stroke="#bbb"/></g>`,
  droite: `<g transform="translate(300,0) scale(-1,1)"><path d="M15,104 L15,84 Q16,76 30,72 L72,66 Q96,40 132,38 L190,38 Q222,40 242,64 L270,70 Q287,74 287,88 L287,104 Z" stroke="#333" stroke-width="2" fill="#f6f6f8"/><path d="M100,64 Q112,48 134,46 L150,46 L150,64 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><path d="M158,46 L188,46 Q208,48 222,64 L158,64 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><line x1="154" y1="46" x2="154" y2="104" stroke="#999"/><rect x="268" y="82" width="12" height="7" rx="2" fill="#fff" stroke="#333"/><rect x="18" y="82" width="10" height="7" rx="2" fill="#e8b4b4" stroke="#333"/><circle cx="68" cy="106" r="20" stroke="#333" stroke-width="2" fill="#444"/><circle cx="68" cy="106" r="9" fill="#ddd" stroke="#333"/><circle cx="234" cy="106" r="20" stroke="#333" stroke-width="2" fill="#444"/><circle cx="234" cy="106" r="9" fill="#ddd" stroke="#333"/><line x1="4" y1="126" x2="296" y2="126" stroke="#bbb"/></g>`,
  avant: `<g><rect x="50" y="98" width="28" height="36" rx="5" stroke="#333" stroke-width="2" fill="#444"/><rect x="222" y="98" width="28" height="36" rx="5" stroke="#333" stroke-width="2" fill="#444"/><path d="M58,112 L58,74 Q58,64 70,62 L92,32 Q97,26 108,26 L192,26 Q203,26 208,32 L230,62 Q242,64 242,74 L242,112 Z" stroke="#333" stroke-width="2" fill="#f6f6f8"/><path d="M100,34 L200,34 L218,60 L82,60 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><ellipse cx="82" cy="78" rx="14" ry="8" fill="#fff6c9" stroke="#333"/><ellipse cx="218" cy="78" rx="14" ry="8" fill="#fff6c9" stroke="#333"/><rect x="120" y="86" width="60" height="16" rx="3" fill="#ddd" stroke="#333"/><rect x="126" y="92" width="48" height="14" rx="2" fill="#fff" stroke="#333"/><line x1="40" y1="134" x2="260" y2="134" stroke="#bbb"/></g>`,
  arriere: `<g><rect x="50" y="98" width="28" height="36" rx="5" stroke="#333" stroke-width="2" fill="#444"/><rect x="222" y="98" width="28" height="36" rx="5" stroke="#333" stroke-width="2" fill="#444"/><path d="M58,112 L58,74 Q58,64 70,62 L92,32 Q97,26 108,26 L192,26 Q203,26 208,32 L230,62 Q242,64 242,74 L242,112 Z" stroke="#333" stroke-width="2" fill="#f6f6f8"/><path d="M100,34 L200,34 L218,60 L82,60 Z" stroke="#333" stroke-width="2" fill="#cfe3f1"/><rect x="64" y="72" width="26" height="14" rx="3" fill="#e8a0a0" stroke="#333"/><rect x="210" y="72" width="26" height="14" rx="3" fill="#e8a0a0" stroke="#333"/><rect x="126" y="92" width="48" height="14" rx="2" fill="#fff" stroke="#333"/><line x1="40" y1="134" x2="260" y2="134" stroke="#bbb"/></g>`,
};

const emptyContenu = (): Contenu => ({ i: {}, c: {}, cles: '', autres: '', par: '' });

const today = () => new Date().toISOString().slice(0, 10);

const blankForm = () => ({
  entry_date: today(),
  origin: 'Achat Auto Rechange',
  vehicle_type: '',
  brand: '',
  model: '',
  condition_state: '',
  year: '',
  vin: '',
  color: '',
  fuel: '',
  mileage: '',
  supplier: '',
  purchasePrice: '',
  salePrice: '',
  currency: 'USD',
  reserved: false,
  site: 'garage_limete',
  observations: '',
});

type IntakeForm = ReturnType<typeof blankForm>;

type VehicleRow = {
  id: number;
  brand: string;
  model: string;
  year?: number | null;
  vin?: string;
  mileage?: number | null;
  purchasePrice?: number | null;
  salePrice?: number | null;
  currency?: string;
  origin?: string;
  vehicle_type?: string;
  condition_state?: string;
  color?: string;
  fuel?: string;
  supplier?: string;
  entry_date?: string;
  reserved?: number;
  site?: string;
  observations?: string;
  keys_count?: number | null;
  etat_points?: string;
  contenu?: string;
};

function money(n: number | null | undefined, currency?: string) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return `${Number(n).toLocaleString('fr-FR')}${currency === 'CDF' ? ' CDF' : ' $'}`;
}

function garageLabel(site?: string) {
  if (site === 'garage_lubumbashi') return 'Lubumbashi';
  if (site === 'garage_kolwezi') return 'Kolwezi';
  if (site === 'garage_gombe') return 'Kimpwanza';
  if (site === 'showroom') return 'Gombe';
  return 'Limete';
}

function parsePoints(raw?: string): Point[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function parseContenu(raw?: string): Contenu {
  if (!raw) return emptyContenu();
  try {
    const data = JSON.parse(raw);
    return {
      i: data.i || {},
      c: data.c || {},
      cles: data.cles ?? '',
      autres: data.autres ?? '',
      par: data.par ?? '',
    };
  } catch {
    return emptyContenu();
  }
}

function optionalNumber(value: string) {
  if (value.trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function esc(value: unknown) {
  return String(value ?? '').replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[char] || char));
}

function diagramsHtml(points: Point[]) {
  return VIEWS.map((view) => {
    const marks = points.map((point, index) => point.v === view.id
      ? `<g><circle cx="${point.x}" cy="${point.y}" r="12" fill="${DAMAGE.find((d) => d.id === point.t)?.color}" stroke="#fff" stroke-width="2"/><text x="${point.x}" y="${point.y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${index + 1}</text></g>`
      : '').join('');
    return `<figure style="margin:0"><svg viewBox="0 0 300 150" width="180" height="90">${SHAPE[view.id]}${marks}</svg><figcaption style="text-align:center;font-size:12px">${esc(view.label)}</figcaption></figure>`;
  }).join('');
}

function printFiche(row: VehicleRow) {
  const points = parsePoints(row.etat_points);
  const contenu = parseContenu(row.contenu);
  const marks = points.map((point, index) => {
    const view = VIEWS.find((item) => item.id === point.v)?.label;
    const kind = DAMAGE.find((item) => item.id === point.t)?.label;
    return `<li>${index + 1}. ${esc(view)} — ${esc(kind)}${point.n ? ` — ${esc(point.n)}` : ''}</li>`;
  }).join('') || '<li>Aucun choc pointé</li>';
  const bodyWord = (state: string) => state === 'bon' ? 'Bon' : state === 'abime' ? 'Abîmé' : state === 'manque' ? 'Manquant' : 'Non vérifié';
  const body = BODY_ITEMS.map(([key, label]) => `<li>${esc(label)} : ${bodyWord(contenu.c[key] || '')}</li>`).join('');
  const items = ITEMS.map(([key, label]) => {
    const state = contenu.i[key] || '';
    const word = state === 'p' ? 'Présent' : state === 'a' ? 'Absent' : 'Non vérifié';
    return `<li>${esc(label)} : ${word}</li>`;
  }).join('');
  const pair = (label: string, value: string) => `<tr><td>${esc(label)}</td><td>${esc(value)}</td></tr>`;
  openA4Window(`Fiche ${row.brand} ${row.model}`, `
    <article data-a4-print class="a4-sheet">
      <div class="a4-top"></div>
      <header class="a4-head">
        <div class="a4-brand">
          <img class="a4-logo" src="__LOGO__" alt="AUTO RECHANGE">
          <div><strong>AUTO RECHANGE</strong><p>Fiche d'entrée véhicule<br>${esc(garageLabel(row.site))}</p></div>
        </div>
        <div class="a4-doc">
          <p class="a4-kicker">Atelier</p>
          <h1 class="a4-title">Entrée</h1>
          <div class="a4-meta">Véhicule<b>${esc(row.brand)} ${esc(row.model)}</b>Date<b>${esc(row.entry_date || '—')}</b></div>
        </div>
      </header>
      <div class="a4-body">
        <div class="a4-grid">
          <div class="a4-card"><h3>Identité</h3><p>${esc(row.brand)} ${esc(row.model)}</p><p class="muted">Châssis ${esc(row.vin || '—')} · ${row.year ?? '—'} · ${esc(row.color || '—')} · ${esc(row.fuel || '—')}</p></div>
          <div class="a4-card"><h3>Entrée</h3><p>${esc(row.origin || '—')}</p><p class="muted">${esc(row.condition_state || '—')} · ${row.mileage ?? '—'} km · ${row.reserved ? 'Réservé' : 'Non réservé'}</p></div>
        </div>
        <table class="a4-table">
          <thead><tr><th>Rubrique</th><th>Valeur</th></tr></thead>
          <tbody>
            ${pair('Fournisseur', row.supplier || '—')}
            ${pair("Prix d'achat", money(row.purchasePrice, row.currency))}
            ${pair('Prix affiché', money(row.salePrice, row.currency))}
            ${pair('Clés remises', contenu.cles || '—')}
            ${pair('Vérifié par', contenu.par || '—')}
            ${pair('Observations', row.observations || '—')}
          </tbody>
        </table>
        <h3 style="margin:14px 0 0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#0C4A8A">Chocs</h3>
        <div class="a4-views">${diagramsHtml(points)}</div>
        <ul>${marks}</ul>
        <h3 style="margin:14px 0 0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#0C4A8A">Portes et carrosserie</h3>
        <ul>${body}</ul>
        <h3 style="margin:14px 0 0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#0C4A8A">Contenu</h3>
        <ul>${items}</ul>
      </div>
      <footer class="a4-foot"><strong>AUTO RECHANGE</strong><br>Document d'entrée atelier · ${esc(contenu.autres || '')}</footer>
    </article>`);
}

function Diagrams({ points, onAdd }: { points: Point[]; onAdd?: (view: ViewId, event: MouseEvent<SVGSVGElement>) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
      {VIEWS.map((view) => (
        <figure key={view.id} className="rounded-lg border border-brand-border bg-white p-1">
          <svg
            viewBox="0 0 300 150"
            className={`h-auto w-full ${onAdd ? 'cursor-crosshair' : ''}`}
            onClick={onAdd ? (event) => onAdd(view.id, event) : undefined}
            dangerouslySetInnerHTML={{ __html: `${SHAPE[view.id]}${points.map((point, index) => point.v === view.id ? `<g><circle cx="${point.x}" cy="${point.y}" r="12" fill="${DAMAGE.find((d) => d.id === point.t)?.color}" stroke="#fff" stroke-width="2"/><text x="${point.x}" y="${point.y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${index + 1}</text></g>` : '').join('')}` }}
          />
          <figcaption className="text-center text-xs font-semibold text-brand-muted">{view.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function VehicleIntake() {
  const ui = useUi();
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const [rows, setRows] = useState<VehicleRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [siteFilter, setSiteFilter] = useState<'all' | 'garage_limete' | 'garage_gombe' | 'garage_lubumbashi' | 'garage_kolwezi'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'Achat Auto Rechange' | 'Dépôt-vente'>('all');
  const [reservedFilter, setReservedFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewId, setViewId] = useState<number | null>(null);
  const [flashId, setFlashId] = useState<number | null>(null);
  const [damage, setDamage] = useState<DamageId>('choc');
  const [points, setPoints] = useState<Point[]>([]);
  const [contenu, setContenu] = useState<Contenu>(emptyContenu);
  const [form, setForm] = useState<IntakeForm>(blankForm);

  const load = async () => {
    const res = await apiFetch('vehicles');
    const data = await res.json().catch(() => []);
    setRows(Array.isArray(data) ? data.filter((v) => String(v.site || '').startsWith('garage')) : []);
    setLoaded(true);
  };

  useEffect(() => { load().catch(() => setLoaded(true)); }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((v) => {
      if (siteFilter !== 'all' && v.site !== siteFilter) return false;
      if (originFilter !== 'all' && v.origin !== originFilter) return false;
      if (reservedFilter === 'yes' && !v.reserved) return false;
      if (reservedFilter === 'no' && v.reserved) return false;
      if (!q) return true;
      return `${v.brand} ${v.model} ${v.vin} ${v.supplier} ${v.color} ${v.fuel} ${v.origin} ${v.condition_state} ${v.observations}`.toLowerCase().includes(q);
    });
  }, [rows, query, siteFilter, originFilter, reservedFilter]);

  const viewed = rows.find((row) => row.id === viewId) || null;

  const markBody = (key: string) => {
    setContenu((prev) => {
      const current = prev.c[key] || '';
      const next: BodyState = current === '' ? 'bon' : current === 'bon' ? 'abime' : current === 'abime' ? 'manque' : '';
      return { ...prev, c: { ...prev.c, [key]: next } };
    });
  };

  const markItem = (key: string) => {
    setContenu((prev) => {
      const current = prev.i[key] || '';
      const next: ItemState = current === '' ? 'p' : current === 'p' ? 'a' : '';
      return { ...prev, i: { ...prev.i, [key]: next } };
    });
  };

  const addPoint = (view: ViewId, event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 300);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 150);
    setPoints((prev) => [...prev, { v: view, x, y, t: damage, n: '' }]);
  };

  const payload = () => ({
    brand: form.brand,
    model: form.model,
    year: optionalNumber(form.year),
    mileage: optionalNumber(form.mileage),
    vin: form.vin,
    status: form.reserved ? 'reserve' : 'disponible',
    purchasePrice: optionalNumber(form.purchasePrice),
    salePrice: optionalNumber(form.salePrice),
    currency: form.currency,
    origin: form.origin,
    vehicle_type: form.vehicle_type,
    condition_state: form.condition_state,
    color: form.color,
    fuel: form.fuel,
    supplier: form.supplier,
    entry_date: form.entry_date,
    reserved: form.reserved,
    keys_count: optionalNumber(contenu.cles),
    observations: form.observations,
    site: form.site,
    etat_points: points.length ? JSON.stringify(points) : '',
    contenu: JSON.stringify(contenu),
  });

  const resetEntry = (previous: IntakeForm) => {
    setEditingId(null);
    setPoints([]);
    setContenu(emptyContenu());
    setForm({ ...blankForm(), entry_date: previous.entry_date, origin: previous.origin, currency: previous.currency, site: previous.site });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const res = await apiFetch(editingId ? `vehicles/${editingId}` : 'vehicles', {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload()),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      const message = body.error || 'Enregistrement impossible';
      setError(message);
      toastError(message);
      return;
    }
    const savedId = body.id as number;
    resetEntry(form);
    await load();
    setFlashId(savedId);
    setViewId(savedId);
    success(editingId ? 'Véhicule mis à jour' : 'Véhicule enregistré');
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const startEdit = (row: VehicleRow) => {
    const saved = parseContenu(row.contenu);
    setEditingId(row.id);
    setViewId(row.id);
    setPoints(parsePoints(row.etat_points));
    setContenu({ ...saved, cles: saved.cles || (row.keys_count ? String(row.keys_count) : '') });
    setForm({
      entry_date: row.entry_date || today(),
      origin: row.origin || 'Achat Auto Rechange',
      vehicle_type: row.vehicle_type || '',
      brand: row.brand || '',
      model: row.model || '',
      condition_state: row.condition_state || '',
      year: row.year == null ? '' : String(row.year),
      vin: row.vin || '',
      color: row.color || '',
      fuel: row.fuel || '',
      mileage: row.mileage == null ? '' : String(row.mileage),
      supplier: row.supplier || '',
      purchasePrice: row.purchasePrice == null ? '' : String(row.purchasePrice),
      salePrice: row.salePrice == null ? '' : String(row.salePrice),
      currency: row.currency || 'USD',
      reserved: Boolean(row.reserved),
      site: row.site || 'garage_limete',
      observations: row.observations || '',
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const remove = async (row: VehicleRow) => {
    if (!window.confirm(`Supprimer ${row.brand} ${row.model} du stock garage ?`)) return;
    const res = await apiFetch(`vehicles/${row.id}`, { method: 'DELETE' });
    if (!res.ok) {
      toastError('Suppression impossible');
      return;
    }
    if (editingId === row.id) resetEntry(form);
    if (viewId === row.id) setViewId(null);
    success('Véhicule supprimé');
    await load();
  };

  const openWorkshop = async (row: VehicleRow) => {
    if (!window.confirm(`Ouvrir un ordre d'atelier pour ${row.brand} ${row.model} ?`)) return;
    const site = row.site === 'garage_gombe' || row.site === 'garage_lubumbashi' || row.site === 'garage_kolwezi' || row.site === 'garage_limete' ? row.site : 'garage_limete';
    const res = await apiFetch('repairs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicle: `${row.brand} ${row.model}${row.year ? ` ${row.year}` : ''}${row.vin ? ` · ${row.vin}` : ''}`,
        client: row.supplier || row.origin || 'Garage',
        status: 'Diagnostic',
        garage_site: site,
      }),
    });
    if (!res.ok) {
      toastError("Impossible d'ouvrir l'ordre d'atelier");
      return;
    }
    success('Ordre d\'atelier ouvert');
    router.push(site === 'garage_gombe' ? '/garage/gombe' : site === 'garage_lubumbashi' ? '/garage/lubumbashi' : site === 'garage_kolwezi' ? '/garage/kolwezi' : '/garage/limete');
  };

  const exportCsv = () => {
    const header = ['Date', 'Origine', 'Type', 'Marque', 'Modèle', 'VIN', 'Km', 'Prix achat', 'Prix affiché', 'Site'];
    const lines = visible.map((v) => [v.entry_date, v.origin, v.vehicle_type, v.brand, v.model, v.vin, v.mileage ?? '', v.purchasePrice ?? '', v.salePrice ?? '', garageLabel(v.site)].map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';'));
    const blob = new Blob([`\uFEFF${[header.join(';'), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'entrees-vehicules.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const field = 'input-field';
  const chip = (active: boolean) => `rounded-full px-3 py-1 text-xs font-semibold ${active ? 'bg-brand-red text-white' : 'border border-brand-border text-brand-muted'}`;

  return (
    <DashboardShell active="garage" title="Fiche d'entrée" subtitle="Portes, carrosserie, contenu et état des lieux">
      <form ref={formRef} onSubmit={submit} className="card-white space-y-6 p-5">
        <h2 className="border-l-4 border-brand-red pl-3 text-lg font-semibold text-brand-heading">
          {editingId ? 'Modifier la fiche d\'entrée' : "Fiche d'entrée — achat ou dépôt-vente"}
        </h2>

        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-muted">Identité du véhicule</h3>
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
            <label className="text-xs font-semibold text-brand-muted">Date d&apos;entrée *
              <input required type="date" className={`${field} mt-1`} value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Origine du véhicule
              <select className={`${field} mt-1`} value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })}>
                <option>Achat Auto Rechange</option>
                <option>Dépôt-vente</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-brand-muted">Type *
              <select required className={`${field} mt-1`} value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}>
                <option value="">Choisir…</option>
                <option>Occasion</option>
                <option>Neuf</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-brand-muted">État du véhicule
              <select className={`${field} mt-1`} value={form.condition_state} onChange={(e) => setForm({ ...form, condition_state: e.target.value })}>
                <option value="">—</option>
                <option>Prêt à vendre</option>
                <option>En transit</option>
                <option>En dédouanement</option>
                <option>En réparation</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-brand-muted">Marque *
              <input required list="brands" className={`${field} mt-1`} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
              <datalist id="brands">{BRANDS.map((brand) => <option key={brand} value={brand} />)}</datalist>
            </label>
            <label className="text-xs font-semibold text-brand-muted">Modèle *
              <input required className={`${field} mt-1`} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Année
              <input type="number" className={`${field} mt-1`} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">N° de châssis (VIN)
              <input className={`${field} mt-1`} value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Couleur
              <input className={`${field} mt-1`} value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Carburant
              <select className={`${field} mt-1`} value={form.fuel} onChange={(e) => setForm({ ...form, fuel: e.target.value })}>
                <option value="">—</option>
                <option>Essence</option>
                <option>Diesel</option>
                <option>Hybride</option>
                <option>Électrique</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-brand-muted">Kilométrage
              <input type="number" className={`${field} mt-1`} value={form.mileage} onChange={(e) => setForm({ ...form, mileage: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Fournisseur
              <input className={`${field} mt-1`} value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
            </label>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-muted">Prix et garage</h3>
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
            <label className="text-xs font-semibold text-brand-muted">Prix d&apos;achat
              <input type="number" className={`${field} mt-1`} value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Prix affiché
              <input type="number" className={`${field} mt-1`} value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Devise
              <select className={`${field} mt-1`} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                <option>USD</option>
                <option>CDF</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-brand-muted">Garage
              <select className={`${field} mt-1`} value={form.site} onChange={(e) => setForm({ ...form, site: e.target.value })}>
                <option value="garage_limete">Limete</option>
                <option value="garage_gombe">Kimpwanza</option>
                <option value="garage_lubumbashi">Lubumbashi</option>
                <option value="garage_kolwezi">Kolwezi</option>
              </select>
            </label>
            <label className="flex items-end gap-2 pb-2 text-sm font-semibold text-brand-heading">
              <input type="checkbox" checked={form.reserved} onChange={(e) => setForm({ ...form, reserved: e.target.checked })} />
              Réservé
            </label>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-brand-muted">État des lieux</h3>
          <p className="text-sm text-brand-muted">Choisissez le type de dommage, puis touchez l&apos;endroit sur le schéma.</p>
          <div className="flex flex-wrap gap-2">
            {DAMAGE.map((item) => (
              <button key={item.id} type="button" onClick={() => setDamage(item.id)} className="rounded-full border px-3 py-1.5 text-sm text-brand-heading" style={{ borderColor: damage === item.id ? item.color : undefined, boxShadow: damage === item.id ? `0 0 0 2px ${item.color}55` : undefined }}>
                <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                {item.label}
              </button>
            ))}
          </div>
          <Diagrams points={points} onAdd={addPoint} />
          <div className="space-y-2">
            {points.map((point, index) => (
              <div key={`${point.v}-${point.x}-${point.y}-${index}`} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: DAMAGE.find((d) => d.id === point.t)?.color }}>{index + 1}</span>
                <span className="min-w-40 text-brand-heading">{VIEWS.find((v) => v.id === point.v)?.label} · {DAMAGE.find((d) => d.id === point.t)?.label}</span>
                <input className={`${field} max-w-xs`} placeholder="Précision (facultatif)" value={point.n} onChange={(e) => setPoints(points.map((item, i) => i === index ? { ...item, n: e.target.value } : item))} />
                <button type="button" className="text-red-600" onClick={() => setPoints(points.filter((_, i) => i !== index))}>Retirer</button>
              </div>
            ))}
          </div>
          <div className="space-y-4 rounded-xl border border-brand-border p-4">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-brand-heading">Portes et carrosserie</h3>
              <p className="mt-1 text-sm text-brand-muted">Touchez chaque élément : <b className="text-emerald-700">bon</b>, puis <b className="text-amber-700">abîmé</b>, puis <b className="text-red-700">manquant</b>, puis non vérifié.</p>
            </div>
            {BODY.map((group) => (
              <div key={group.title}>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-muted">{group.title}</p>
                <div className="flex flex-wrap gap-2">
                  {group.items.map(([key, label]) => {
                    const state = contenu.c[key] || '';
                    const tone = state === 'bon'
                      ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-700'
                      : state === 'abime'
                        ? 'border-amber-600 bg-amber-50 font-semibold text-amber-800'
                        : state === 'manque'
                          ? 'border-red-600 bg-red-50 font-semibold text-red-700'
                          : 'border-brand-border text-brand-heading';
                    const mark = state === 'bon' ? 'Bon · ' : state === 'abime' ? 'Abîmé · ' : state === 'manque' ? 'Manquant · ' : '☐ ';
                    return (
                      <button key={key} type="button" onClick={() => markBody(key)} className={`rounded-full border px-3 py-2 text-sm ${tone}`}>
                        {mark}{label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-outline rounded-full" onClick={() => setContenu({ ...contenu, c: Object.fromEntries(BODY_ITEMS.map(([key]) => [key, 'bon'])) })}>Tout bon</button>
              <button type="button" className="btn-outline rounded-full" onClick={() => setContenu((prev) => ({ ...prev, c: {} }))}>Remettre la carrosserie à zéro</button>
            </div>
          </div>
          <p className="text-sm text-brand-muted">Touchez un élément pour le marquer <b className="text-emerald-700">présent</b>, puis <b className="text-red-700">absent</b>, puis non vérifié.</p>
          <div className="flex flex-wrap gap-2">
            {ITEMS.map(([key, label]) => {
              const state = contenu.i[key] || '';
              return (
                <button key={key} type="button" onClick={() => markItem(key)} className={`rounded-full border px-3 py-2 text-sm ${state === 'p' ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-700' : state === 'a' ? 'border-red-600 bg-red-50 font-semibold text-red-700' : 'border-brand-border text-brand-heading'}`}>
                  {state === 'p' ? '✔ ' : state === 'a' ? '✘ ' : '☐ '}{label}
                </button>
              );
            })}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-xs font-semibold text-brand-muted">Nombre de clés remises
              <input type="number" min="0" className={`${field} mt-1`} value={contenu.cles} onChange={(e) => setContenu({ ...contenu, cles: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Autres éléments / remarques
              <input className={`${field} mt-1`} placeholder="Ex. rétroviseur droit cassé, bâche…" value={contenu.autres} onChange={(e) => setContenu({ ...contenu, autres: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-brand-muted">Vérifié par
              <input className={`${field} mt-1`} value={contenu.par} onChange={(e) => setContenu({ ...contenu, par: e.target.value })} />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-outline rounded-full" onClick={() => setContenu({ ...contenu, i: Object.fromEntries(ITEMS.map(([key]) => [key, 'p'])) })}>Tout présent</button>
            <button type="button" className="btn-outline rounded-full" onClick={() => setContenu((prev) => ({ ...prev, i: {} }))}>Tout remettre à zéro</button>
          </div>
          <label className="block text-xs font-semibold text-brand-muted">Observations
            <textarea rows={3} className={`${field} mt-1`} value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} />
          </label>
        </section>

        <div className="sticky bottom-0 z-10 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-brand-border bg-brand-surface px-5 py-3">
          <p className="text-sm text-red-600">{error}</p>
          <div className="flex gap-2">
            {editingId ? <button type="button" className="btn-outline rounded-lg px-4 py-2" onClick={() => resetEntry(form)}>{ui.cancel}</button> : null}
            <button className="btn-primary rounded-lg px-6 py-2" disabled={saving} type="submit">{saving ? 'Enregistrement…' : editingId ? 'Mettre à jour' : 'Enregistrer'}</button>
          </div>
        </div>
      </form>

      <section ref={listRef} className="card-white mt-5 p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Marque, modèle, châssis, couleur…" className={`${field} max-w-sm`} />
          <button type="button" className={chip(siteFilter === 'all')} onClick={() => setSiteFilter('all')}>Tous les garages</button>
          <button type="button" className={chip(siteFilter === 'garage_limete')} onClick={() => setSiteFilter('garage_limete')}>Limete</button>
          <button type="button" className={chip(siteFilter === 'garage_gombe')} onClick={() => setSiteFilter('garage_gombe')}>Kimpwanza</button>
          <button type="button" className={chip(siteFilter === 'garage_lubumbashi')} onClick={() => setSiteFilter('garage_lubumbashi')}>Lubumbashi</button>
          <button type="button" className={chip(siteFilter === 'garage_kolwezi')} onClick={() => setSiteFilter('garage_kolwezi')}>Kolwezi</button>
          <button type="button" className={chip(originFilter === 'all')} onClick={() => setOriginFilter('all')}>Toutes origines</button>
          <button type="button" className={chip(originFilter === 'Achat Auto Rechange')} onClick={() => setOriginFilter('Achat Auto Rechange')}>Achat</button>
          <button type="button" className={chip(originFilter === 'Dépôt-vente')} onClick={() => setOriginFilter('Dépôt-vente')}>Dépôt-vente</button>
          <button type="button" className={chip(reservedFilter === 'yes')} onClick={() => setReservedFilter(reservedFilter === 'yes' ? 'all' : 'yes')}>Réservé</button>
          <button type="button" className="btn-outline ml-auto rounded-full" onClick={exportCsv}>Exporter en CSV (Excel)</button>
        </div>
        {!loaded ? (
          <p className="py-8 text-center text-sm text-brand-muted">{ui.loading}</p>
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-brand-muted">{rows.length === 0 ? 'Aucun enregistrement pour le moment. Utilisez le formulaire ci-dessus pour ajouter le premier.' : 'Aucun véhicule ne correspond à cette recherche.'}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="table-head text-brand-muted">
                <tr>{['Date', 'Véhicule', 'Origine', 'VIN', 'Km', 'Prix achat', 'Prix affiché', 'Garage', ''].map((h) => <th key={h || 'actions'} className="px-4 py-3">{h}</th>)}</tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.id} className={`border-b border-brand-border ${flashId === row.id ? 'bg-emerald-500/10' : ''}`}>
                    <td className="px-4 py-3">{row.entry_date}</td>
                    <td className="px-4 py-3 font-medium">{row.brand} {row.model} {row.year ?? ''}</td>
                    <td className="px-4 py-3">{row.origin}</td>
                    <td className="px-4 py-3">{row.vin || '—'}</td>
                    <td className="px-4 py-3">{row.mileage ?? '—'}</td>
                    <td className="px-4 py-3">{money(row.purchasePrice, row.currency)}</td>
                    <td className="px-4 py-3">{money(row.salePrice, row.currency)}</td>
                    <td className="px-4 py-3">{garageLabel(row.site)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="text-brand-heading underline" onClick={() => setViewId(viewId === row.id ? null : row.id)}>Voir</button>
                        <button type="button" className="text-brand-heading underline" onClick={() => startEdit(row)}>Modifier</button>
                        <button type="button" className="text-brand-heading underline" onClick={() => printFiche(row)}>Imprimer</button>
                        <button type="button" className="text-brand-heading underline" onClick={() => openWorkshop(row)}>Atelier</button>
                        <button type="button" className="text-red-600 underline" onClick={() => remove(row)}>{ui.delete}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {viewed ? (
          <article className="mt-5 rounded-xl border border-brand-border p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-brand-heading">{viewed.brand} {viewed.model} — état des lieux</h3>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-outline rounded-full" onClick={() => printFiche(viewed)}>Imprimer la fiche</button>
                <button type="button" className="btn-outline rounded-full" onClick={() => openWorkshop(viewed)}>Ouvrir un ordre d&apos;atelier</button>
              </div>
            </div>
            <p className="mb-3 text-sm text-brand-muted">{viewed.entry_date} · {viewed.origin} · {garageLabel(viewed.site)} · {viewed.color || 'couleur non saisie'} · {viewed.observations || 'aucune observation'}</p>
            <Diagrams points={parsePoints(viewed.etat_points)} />
            <div className="mt-3 flex flex-wrap gap-2">
              {BODY_ITEMS.map(([key, label]) => {
                const state = parseContenu(viewed.contenu).c[key] || '';
                const tone = state === 'bon' ? 'border-emerald-600 text-emerald-700' : state === 'abime' ? 'border-amber-600 text-amber-800' : state === 'manque' ? 'border-red-600 text-red-700' : 'border-brand-border text-brand-muted';
                const mark = state === 'bon' ? 'Bon · ' : state === 'abime' ? 'Abîmé · ' : state === 'manque' ? 'Manquant · ' : '☐ ';
                return <span key={key} className={`rounded-full border px-3 py-1 text-xs ${tone}`}>{mark}{label}</span>;
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {ITEMS.map(([key, label]) => {
                const state = parseContenu(viewed.contenu).i[key] || '';
                return <span key={key} className={`rounded-full border px-3 py-1 text-xs ${state === 'p' ? 'border-emerald-600 text-emerald-700' : state === 'a' ? 'border-red-600 text-red-700' : 'border-brand-border text-brand-muted'}`}>{state === 'p' ? '✔ ' : state === 'a' ? '✘ ' : '☐ '}{label}</span>;
              })}
            </div>
          </article>
        ) : null}
      </section>
    </DashboardShell>
  );
}

