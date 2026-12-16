const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'auto-republic-dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const PUBLIC_PATHS = new Set([
  '/',
  '/auth/login',
  '/auth/logout',
  '/setup',
  '/health',
]);

const VALID_ROLES = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'RESPONSABLE_GARAGE',
  'RESPONSABLE_SHOWROOM',
  'RECEPTIONNISTE',
  'TECHNICIEN',
  'COMPTABLE',
  'ADMIN_SITE',
]);

function isBcryptHash(value) {
  return typeof value === 'string' && value.startsWith('$2');
}

async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

async function verifyPassword(plain, stored) {
  if (isBcryptHash(stored)) {
    return bcrypt.compare(plain, stored);
  }
  return plain === stored;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      site: user.site_affectation || '',
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7);
  }
  return null;
}

function sanitizeUser(user) {
  if (!user) return user;
  const { password, ...safeUser } = user;
  return safeUser;
}

function createAuthMiddleware(dbGet) {
  return async function authenticate(req, res, next) {
    const path = req.path;
    if (PUBLIC_PATHS.has(path)) {
      return next();
    }
    if (req.method === 'POST' && path === '/setup') {
      return next();
    }

    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentification requise' });
    }

    try {
      const payload = verifyToken(token);
      const user = await dbGet('SELECT * FROM users WHERE id = ?', [payload.sub]);
      if (!user) {
        return res.status(401).json({ error: 'Utilisateur introuvable' });
      }
      req.user = sanitizeUser(user);
      req.auth = payload;
      next();
    } catch {
      return res.status(401).json({ error: 'Token invalide ou expiré' });
    }
  };
}

function requireRoles(...roles) {
  const allowed = new Set(roles);
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentification requise' });
    }
    if (!allowed.has(req.user.role)) {
      return res.status(403).json({ error: 'Accès refusé' });
    }
    next();
  };
}

module.exports = {
  JWT_SECRET,
  VALID_ROLES,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  extractBearerToken,
  sanitizeUser,
  createAuthMiddleware,
  requireRoles,
  isBcryptHash,
};
