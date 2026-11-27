const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  sanitizeUser,
} = require('../lib/auth');

test('hashPassword + verifyPassword', async () => {
  const hash = await hashPassword('password123');
  assert.ok(hash.startsWith('$2'));
  assert.equal(await verifyPassword('password123', hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
});

test('signToken + verifyToken', async () => {
  const user = { id: 1, email: 'admin@autorepublic.com', role: 'SUPER_ADMIN' };
  const token = signToken(user);
  const payload = verifyToken(token);
  assert.equal(payload.sub, 1);
  assert.equal(payload.email, user.email);
  assert.equal(payload.role, user.role);
});

test('sanitizeUser removes password', () => {
  const safe = sanitizeUser({ id: 1, email: 'a@b.com', password: 'secret', role: 'ADMIN' });
  assert.equal(safe.password, undefined);
  assert.equal(safe.email, 'a@b.com');
});
