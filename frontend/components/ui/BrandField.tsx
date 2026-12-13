'use client';

import BrandLogo from '@/components/ui/BrandLogo';
import { CAR_BRANDS, type CarBrandGroup } from '@/src/lib/carBrands';
import { useLocale } from '@/src/lib/localeContext';
import { useMemo, useState } from 'react';

const GROUP_LABELS: Record<CarBrandGroup, { fr: string; en: string; ar: string }> = {
  jp: { fr: 'Japon', en: 'Japan', ar: 'اليابان' },
  kr: { fr: 'Corée', en: 'Korea', ar: 'كوريا' },
  eu: { fr: 'Europe', en: 'Europe', ar: 'أوروبا' },
  us: { fr: 'Amérique', en: 'Americas', ar: 'أمريكا' },
  cn: { fr: 'Chine', en: 'China', ar: 'الصين' },
  other: { fr: 'Autres', en: 'Other', ar: 'أخرى' },
};

const ORDER: CarBrandGroup[] = ['jp', 'kr', 'eu', 'us', 'cn', 'other'];

export default function BrandField({
  value,
  onChange,
  className,
  required,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  required?: boolean;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const query = value.trim().toLowerCase();
  const visible = useMemo(
    () => CAR_BRANDS.filter((brand) => !query || brand.name.toLowerCase().includes(query)),
    [query]
  );

  return (
    <div className="relative">
      <input
        required={required}
        className={className}
        value={value}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
      />
      {open && visible.length > 0 && (
        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-2xl border border-brand-border bg-brand-surface py-1 shadow-xl">
          {ORDER.map((group) => {
            const items = visible.filter((brand) => brand.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group}>
                <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-muted">
                  {GROUP_LABELS[group][locale]}
                </p>
                {items.map((brand) => (
                  <button
                    key={brand.name}
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-brand-heading hover:bg-[var(--hover-subtle)]"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange(brand.name);
                      setOpen(false);
                    }}
                  >
                    <BrandLogo name={brand.name} size={18} />
                    <span>{brand.name}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
