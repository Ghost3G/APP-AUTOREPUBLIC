const { SITES, userSite, viewSite, canonicalSite } = require('./lib/scope');

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function registerStock(app, { dbRun, dbGet, dbAll, io }) {
  const ready = (async () => {
    const alters = [
      'ALTER TABLE parts ADD COLUMN brand TEXT',
      'ALTER TABLE parts ADD COLUMN purchase_price REAL DEFAULT 0',
      "ALTER TABLE parts ADD COLUMN currency TEXT DEFAULT 'USD'",
      'ALTER TABLE parts ADD COLUMN min_stock INTEGER DEFAULT 5',
      'ALTER TABLE parts ADD COLUMN photo TEXT',
    ];
    for (const sql of alters) {
      await dbRun(sql).catch(() => null);
    }
    await dbRun(`CREATE TABLE IF NOT EXISTS part_stocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL,
      site TEXT NOT NULL,
      quantity REAL DEFAULT 0,
      UNIQUE(part_id, site)
    )`);
    await dbRun(`CREATE TABLE IF NOT EXISTS part_moves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL,
      site TEXT NOT NULL,
      kind TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      client TEXT,
      note TEXT,
      actor TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    const existing = await dbAll('SELECT id, stock FROM parts');
    for (const part of existing) {
      for (const site of SITES) {
        const row = await dbGet('SELECT id FROM part_stocks WHERE part_id = ? AND site = ?', [part.id, site]);
        if (!row) {
          const quantity = site === 'showroom' ? num(part.stock) : 0;
          await dbRun('INSERT INTO part_stocks (part_id, site, quantity) VALUES (?, ?, ?)', [part.id, site, quantity]);
        }
      }
    }
  })().catch((err) => {
    console.error('Stock schema:', err.message);
  });

  function actor(req) {
    return req.user?.name || req.user?.email || '';
  }

  function siteOf(req, requested) {
    const mine = viewSite(req);
    if (mine) return mine;
    return canonicalSite(requested);
  }

  async function stocksOf(partId) {
    const rows = await dbAll('SELECT site, quantity FROM part_stocks WHERE part_id = ?', [partId]);
    const map = Object.fromEntries(SITES.map((site) => [site, 0]));
    for (const row of rows) {
      if (map[row.site] !== undefined) map[row.site] = num(row.quantity);
    }
    return map;
  }

  async function present(part, viewer) {
    const stocks = await stocksOf(part.id);
    const moves = await dbAll('SELECT DISTINCT site FROM part_moves WHERE part_id = ?', [part.id]);
    const touched = new Set(moves.map((row) => row.site));
    const min = part.min_stock == null ? 5 : num(part.min_stock);
    const isLow = (site) => {
      const quantity = stocks[site];
      if (quantity > 0 && quantity <= min) return true;
      return quantity === 0 && touched.has(site);
    };
    const alertSites = SITES.filter(isLow);
    const base = {
      id: part.id,
      reference: part.reference,
      name: part.name,
      category: part.category || '',
      brand: part.brand || '',
      price: num(part.price),
      purchase_price: num(part.purchase_price),
      currency: part.currency === 'CDF' ? 'CDF' : 'USD',
      min_stock: min,
      photo: part.photo || '',
      stock: viewer ? stocks[viewer] : SITES.reduce((sum, site) => sum + stocks[site], 0),
    };
    if (viewer) {
      return { ...base, site: viewer, alert: isLow(viewer) };
    }
    return { ...base, stocks, alert: alertSites.length > 0, alertSites };
  }

  async function ensureRow(partId, site) {
    await dbRun('INSERT OR IGNORE INTO part_stocks (part_id, site, quantity) VALUES (?, ?, 0)', [partId, site]);
  }

  app.get('/parts', async (req, res) => {
    try {
      await ready;
      const viewer = viewSite(req);
      const parts = await dbAll('SELECT * FROM parts ORDER BY name COLLATE NOCASE');
      const listed = [];
      for (const part of parts) listed.push(await present(part, viewer));
      res.json(listed);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/parts', async (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Nom requis' });
    const site = siteOf(req, body.site);
    if (!site) return res.status(400).json({ error: 'Site requis' });
    try {
      await ready;
      const reference = String(body.reference || '').trim() || `P-${Date.now().toString().slice(-6)}`;
      let part = await dbGet('SELECT * FROM parts WHERE reference = ?', [reference]);
      if (!part) {
        const result = await dbRun(
          `INSERT INTO parts (reference, name, category, stock, price, brand, purchase_price, currency, min_stock)
           VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)`,
          [
            reference,
            name,
            body.category || 'Pièce',
            num(body.price),
            body.brand || '',
            num(body.purchase_price),
            body.currency === 'CDF' ? 'CDF' : 'USD',
            body.min_stock == null || body.min_stock === '' ? 5 : num(body.min_stock),
          ]
        );
        part = await dbGet('SELECT * FROM parts WHERE id = ?', [result.lastID]);
        for (const each of SITES) await ensureRow(part.id, each);
      }
      const qty = num(body.stock ?? body.quantity);
      if (qty > 0) {
        await ensureRow(part.id, site);
        await dbRun('UPDATE part_stocks SET quantity = quantity + ? WHERE part_id = ? AND site = ?', [qty, part.id, site]);
        await dbRun(
          `INSERT INTO part_moves (part_id, site, kind, quantity, unit_price, currency, note, actor)
           VALUES (?, ?, 'entree', ?, ?, ?, ?, ?)`,
          [part.id, site, qty, num(body.purchase_price), body.currency === 'CDF' ? 'CDF' : 'USD', 'Entrée de stock', actor(req)]
        );
      }
      const fresh = await dbGet('SELECT * FROM parts WHERE id = ?', [part.id]);
      const payload = await present(fresh, viewSite(req));
      io.emit('stock:changed', { partId: part.id, site });
      res.status(201).json(payload);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/parts/:id/receive', async (req, res) => {
    const site = siteOf(req, req.body?.site);
    const qty = num(req.body?.quantity);
    if (!site || qty <= 0) return res.status(400).json({ error: 'Site et quantité requis' });
    try {
      await ready;
      const part = await dbGet('SELECT * FROM parts WHERE id = ?', [req.params.id]);
      if (!part) return res.status(404).json({ error: 'Pièce introuvable' });
      await ensureRow(part.id, site);
      await dbRun('UPDATE part_stocks SET quantity = quantity + ? WHERE part_id = ? AND site = ?', [qty, part.id, site]);
      await dbRun(
        `INSERT INTO part_moves (part_id, site, kind, quantity, unit_price, currency, note, actor)
         VALUES (?, ?, 'entree', ?, ?, ?, ?, ?)`,
        [part.id, site, qty, num(part.purchase_price), part.currency || 'USD', req.body?.note || 'Réception', actor(req)]
      );
      const fresh = await dbGet('SELECT * FROM parts WHERE id = ?', [part.id]);
      io.emit('stock:changed', { partId: part.id, site });
      res.json(await present(fresh, viewSite(req)));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/parts/:id/sell', async (req, res) => {
    const site = siteOf(req, req.body?.site);
    const qty = num(req.body?.quantity);
    if (!site || qty <= 0) return res.status(400).json({ error: 'Site et quantité requis' });
    try {
      await ready;
      const part = await dbGet('SELECT * FROM parts WHERE id = ?', [req.params.id]);
      if (!part) return res.status(404).json({ error: 'Pièce introuvable' });
      await ensureRow(part.id, site);
      const row = await dbGet('SELECT quantity FROM part_stocks WHERE part_id = ? AND site = ?', [part.id, site]);
      if (num(row?.quantity) < qty) return res.status(400).json({ error: 'Stock insuffisant sur ce site' });
      await dbRun('BEGIN');
      await dbRun('UPDATE part_stocks SET quantity = quantity - ? WHERE part_id = ? AND site = ?', [qty, part.id, site]);
      await dbRun(
        `INSERT INTO part_moves (part_id, site, kind, quantity, unit_price, currency, client, note, actor)
         VALUES (?, ?, 'vente', ?, ?, ?, ?, ?, ?)`,
        [
          part.id,
          site,
          qty,
          num(req.body?.unit_price || part.price),
          part.currency || 'USD',
          req.body?.client || '',
          'Vente',
          actor(req),
        ]
      );
      await dbRun('COMMIT');
      const fresh = await dbGet('SELECT * FROM parts WHERE id = ?', [part.id]);
      io.emit('stock:changed', { partId: part.id, site });
      res.json(await present(fresh, viewSite(req)));
    } catch (err) {
      await dbRun('ROLLBACK').catch(() => null);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/parts/:id/photo', async (req, res) => {
    try {
      await ready;
      const part = await dbGet('SELECT * FROM parts WHERE id = ?', [req.params.id]);
      if (!part) return res.status(404).json({ error: 'Pièce introuvable' });
      await dbRun('UPDATE parts SET photo = ? WHERE id = ?', [req.body?.photo || '', part.id]);
      const fresh = await dbGet('SELECT * FROM parts WHERE id = ?', [part.id]);
      io.emit('stock:changed', { partId: part.id });
      res.json(await present(fresh, viewSite(req)));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/parts/:id/transfer', async (req, res) => {
    const from = canonicalSite(req.body?.from);
    const to = canonicalSite(req.body?.to);
    const qty = num(req.body?.quantity);
    if (!from || !to || from === to || qty <= 0) return res.status(400).json({ error: 'Sites et quantité requis' });
    const mine = viewSite(req);
    if (mine && mine !== from) return res.status(403).json({ error: 'Transfert uniquement depuis votre site' });
    try {
      await ready;
      const part = await dbGet('SELECT * FROM parts WHERE id = ?', [req.params.id]);
      if (!part) return res.status(404).json({ error: 'Pièce introuvable' });
      await ensureRow(part.id, from);
      await ensureRow(part.id, to);
      const row = await dbGet('SELECT quantity FROM part_stocks WHERE part_id = ? AND site = ?', [part.id, from]);
      if (num(row?.quantity) < qty) return res.status(400).json({ error: 'Stock insuffisant pour le transfert' });
      await dbRun('BEGIN');
      await dbRun('UPDATE part_stocks SET quantity = quantity - ? WHERE part_id = ? AND site = ?', [qty, part.id, from]);
      await dbRun('UPDATE part_stocks SET quantity = quantity + ? WHERE part_id = ? AND site = ?', [qty, part.id, to]);
      await dbRun(
        `INSERT INTO part_moves (part_id, site, kind, quantity, note, actor) VALUES (?, ?, 'sortie', ?, ?, ?)`,
        [part.id, from, qty, `Transfert vers ${to}`, actor(req)]
      );
      await dbRun(
        `INSERT INTO part_moves (part_id, site, kind, quantity, note, actor) VALUES (?, ?, 'entree', ?, ?, ?)`,
        [part.id, to, qty, `Transfert depuis ${from}`, actor(req)]
      );
      await dbRun('COMMIT');
      const fresh = await dbGet('SELECT * FROM parts WHERE id = ?', [part.id]);
      io.emit('stock:changed', { partId: part.id });
      res.json(await present(fresh, viewSite(req)));
    } catch (err) {
      await dbRun('ROLLBACK').catch(() => null);
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/parts/:id', async (req, res) => {
    if (userSite(req.user)) return res.status(403).json({ error: 'Seul l\'administrateur de l\'application peut supprimer une pièce du catalogue' });
    try {
      await ready;
      await dbRun('DELETE FROM part_moves WHERE part_id = ?', [req.params.id]);
      await dbRun('DELETE FROM part_stocks WHERE part_id = ?', [req.params.id]);
      await dbRun('DELETE FROM parts WHERE id = ?', [req.params.id]);
      io.emit('stock:changed', { partId: Number(req.params.id) });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { registerStock };
