const SITES = ['showroom', 'garage_limete', 'garage_gombe', 'garage_lubumbashi', 'garage_kolwezi'];

function isSiteSlug(value) {
  return /^site_[a-z0-9_]{1,40}$/.test(value);
}

function registerSite(id) {
  if (id && !SITES.includes(id)) SITES.push(id);
}

function canonicalSite(value) {
  const v = String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!v || v === 'tous' || v === 'all') return null;
  if (SITES.includes(v) || isSiteSlug(v)) return v;
  if (v.includes('lubumbashi')) return 'garage_lubumbashi';
  if (v.includes('kolwezi')) return 'garage_kolwezi';
  if (v.includes('limete')) return 'garage_limete';
  if (v.includes('kimpwanza')) return 'garage_gombe';
  if (v.includes('garage') && v.includes('gombe')) return 'garage_gombe';
  if (v.includes('showroom') || v === 'gombe') return 'showroom';
  if (v === 'garage') return 'garage_limete';
  return null;
}

function isGlobalUser(user) {
  const role = String(user?.role || '').toUpperCase();
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

function userSite(user) {
  if (!user || isGlobalUser(user)) return null;
  return canonicalSite(user.site_affectation);
}

function viewSite(req) {
  const own = userSite(req.user);
  if (own) return own;
  return canonicalSite(req.headers['x-view-site']);
}

module.exports = { SITES, canonicalSite, isGlobalUser, userSite, viewSite, registerSite, isSiteSlug };
