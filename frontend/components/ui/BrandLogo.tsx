import { findCarBrand } from '@/src/lib/carBrands';

export default function BrandLogo({ name, size = 20 }: { name?: string | null; size?: number }) {
  const brand = findCarBrand(name);
  const label = (name || '').trim();
  if (brand) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-md bg-white p-0.5"
        style={{ width: size + 8, height: size + 8 }}
      >
        <img src={brand.logo} alt="" width={size} height={size} className="h-full w-full object-contain" />
      </span>
    );
  }
  const initials = label.slice(0, 2).toUpperCase() || '·';
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#082B5C] font-bold text-white"
      style={{ width: size + 8, height: size + 8, fontSize: size * 0.42 }}
    >
      {initials}
    </span>
  );
}
