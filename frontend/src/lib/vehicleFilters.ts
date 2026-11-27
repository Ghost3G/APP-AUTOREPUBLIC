export function isShowroomVehicle(vehicle: { site?: string | null }) {
  return !String(vehicle.site || '').startsWith('garage');
}

export type VehicleFilters = {
  search: string;
  status: string;
  brand: string;
  model: string;
  yearMin: string;
  yearMax: string;
  priceMin: string;
  priceMax: string;
  mileageMin: string;
  mileageMax: string;
};

export const defaultVehicleFilters: VehicleFilters = {
  search: '',
  status: 'Tous',
  brand: '',
  model: '',
  yearMin: '',
  yearMax: '',
  priceMin: '',
  priceMax: '',
  mileageMin: '',
  mileageMax: '',
};

export function matchesVehicleFilters(
  vehicle: {
    brand?: string;
    model?: string;
    vin?: string;
    status?: string;
    year?: number;
    salePrice?: number;
    mileage?: number;
  },
  filters: VehicleFilters
) {
  const q = filters.search.trim().toLowerCase();
  if (q) {
    const haystack = `${vehicle.brand ?? ''} ${vehicle.model ?? ''} ${vehicle.vin ?? ''}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (filters.status !== 'Tous' && vehicle.status !== filters.status) return false;

  if (filters.brand.trim() && !vehicle.brand?.toLowerCase().includes(filters.brand.trim().toLowerCase())) {
    return false;
  }

  if (filters.model.trim() && !vehicle.model?.toLowerCase().includes(filters.model.trim().toLowerCase())) {
    return false;
  }

  const year = Number(vehicle.year);
  if (filters.yearMin && year < Number(filters.yearMin)) return false;
  if (filters.yearMax && year > Number(filters.yearMax)) return false;

  const price = Number(vehicle.salePrice ?? 0);
  if (filters.priceMin && price < Number(filters.priceMin)) return false;
  if (filters.priceMax && price > Number(filters.priceMax)) return false;

  const mileage = Number(vehicle.mileage ?? 0);
  if (filters.mileageMin && mileage < Number(filters.mileageMin)) return false;
  if (filters.mileageMax && mileage > Number(filters.mileageMax)) return false;

  return true;
}
