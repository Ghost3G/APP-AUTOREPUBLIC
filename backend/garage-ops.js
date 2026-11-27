const fs = require('fs');
const path = require('path');

const { SITES } = require('./lib/scope');

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function currencyOf(value) {
  return value === 'CDF' ? 'CDF' : 'USD';
}

function registerGarageOps(app, { dbRun, dbGet, dbAll, io }) {
  const alters = [
    "ALTER TABLE vehicles ADD COLUMN currency TEXT DEFAULT 'USD'",
    'ALTER TABLE vehicles ADD COLUMN origin TEXT',
    'ALTER TABLE vehicles ADD COLUMN vehicle_type TEXT',
    'ALTER TABLE vehicles ADD COLUMN condition_state TEXT',
    'ALTER TABLE vehicles ADD COLUMN color TEXT',
    'ALTER TABLE vehicles ADD COLUMN fuel TEXT',
    'ALTER TABLE vehicles ADD COLUMN supplier TEXT',
    'ALTER TABLE vehicles ADD COLUMN entry_date TEXT',
    'ALTER TABLE vehicles ADD COLUMN reserved INTEGER DEFAULT 0',
    'ALTER TABLE vehicles ADD COLUMN keys_count INTEGER DEFAULT 0',
    'ALTER TABLE vehicles ADD COLUMN checklist TEXT',
    'ALTER TABLE vehicles ADD COLUMN observations TEXT',
    'ALTER TABLE vehicles ADD COLUMN site TEXT',
    'ALTER TABLE vehicles ADD COLUMN etat_points TEXT',
    'ALTER TABLE vehicles ADD COLUMN contenu TEXT',
    "ALTER TABLE sales ADD COLUMN currency TEXT DEFAULT 'USD'",
    'ALTER TABLE sales ADD COLUMN seller TEXT',
    'ALTER TABLE sales ADD COLUMN phone TEXT',
    'ALTER TABLE sales ADD COLUMN vehicle_id INTEGER',
    'ALTER TABLE sales ADD COLUMN ordered_vehicle TEXT',
    'ALTER TABLE sales ADD COLUMN delivery_date TEXT',
    "ALTER TABLE invoices ADD COLUMN currency TEXT DEFAULT 'USD'",
    'ALTER TABLE invoices ADD COLUMN lines TEXT',
    "ALTER TABLE repairs ADD COLUMN currency TEXT DEFAULT 'USD'",
    'ALTER TABLE repairs ADD COLUMN labor REAL DEFAULT 0',
    'ALTER TABLE repairs ADD COLUMN parts_amount REAL DEFAULT 0',
    "ALTER TABLE daily_expenses ADD COLUMN currency TEXT DEFAULT 'USD'",
    "ALTER TABLE transactions ADD COLUMN currency TEXT DEFAULT 'USD'",
    "ALTER TABLE parts ADD COLUMN currency TEXT DEFAULT 'USD'",
    "ALTER TABLE parts ADD COLUMN purchase_price REAL DEFAULT 0",
  ];

  const creates = [
    `CREATE TABLE IF NOT EXISTS cash_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE,
      date TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      mode TEXT,
      sale_id INTEGER,
      invoice_id INTEGER,
      repair_id INTEGER,
      client TEXT,
      site TEXT,
      note TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS shop_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE,
      designation TEXT NOT NULL,
      category TEXT,
      quantity REAL DEFAULT 0,
      purchase_price REAL DEFAULT 0,
      sale_price REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      threshold REAL DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS shop_sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE,
      date TEXT,
      article_id INTEGER,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      client TEXT,
      site TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      matricule TEXT UNIQUE,
      name TEXT NOT NULL,
      job TEXT,
      hire_date TEXT,
      pay_mode TEXT DEFAULT 'Mensuel',
      monthly_salary REAL DEFAULT 0,
      day_rate REAL DEFAULT 0,
      transport_day REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      status TEXT DEFAULT 'Actif',
      phone TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      code TEXT NOT NULL,
      UNIQUE(staff_id, date)
    )`,
    `CREATE TABLE IF NOT EXISTS mail_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE,
      direction TEXT,
      date TEXT,
      correspondent TEXT,
      subject TEXT,
      nature TEXT,
      due_date TEXT,
      status TEXT DEFAULT 'Ouvert',
      priority TEXT DEFAULT 'Normale',
      owner TEXT,
      notes TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS debts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE,
      date TEXT,
      person TEXT,
      kind TEXT,
      initial_amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      note TEXT,
      status TEXT DEFAULT 'Ouvert',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS debt_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      debt_id INTEGER NOT NULL,
      date TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      mode TEXT,
      note TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      name TEXT,
      path TEXT,
      mime TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS journal (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at TEXT,
      who TEXT,
      entity TEXT,
      entity_id TEXT,
      action TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS payroll_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      month TEXT NOT NULL,
      salary_paid REAL DEFAULT 0,
      transport_paid REAL DEFAULT 0,
      UNIQUE(staff_id, month)
    )`,
    `CREATE TABLE IF NOT EXISTS company (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT,
      legal_name TEXT,
      capital TEXT,
      slogan TEXT,
      phone TEXT,
      email TEXT,
      website TEXT,
      address TEXT,
      rccm TEXT,
      idnat TEXT,
      tax_number TEXT
    )`,
  ];

  Promise.all(
    alters.map((sql) => dbRun(sql).catch(() => null))
  ).then(() => Promise.all(creates.map((sql) => dbRun(sql)))).catch((err) => {
    console.error('Garage ops schema:', err.message);
  });

  async function log(req, entity, entityId, action) {
    const who = req.user?.name || req.user?.email || '';
    await dbRun(
      'INSERT INTO journal (at, who, entity, entity_id, action) VALUES (?, ?, ?, ?, ?)',
      [new Date().toISOString(), who, entity, String(entityId), action]
    );
  }

  async function nextRef(table, prefix) {
    const year = new Date().getFullYear();
    const row = await dbGet(`SELECT COUNT(*) AS n FROM ${table}`);
    return `${prefix}-${year}-${String((row?.n || 0) + 1).padStart(3, '0')}`;
  }

  app.get('/catalog', (req, res) => {
    const file = path.join(__dirname, 'catalog.json');
    const items = JSON.parse(fs.readFileSync(file, 'utf8'));
    res.json(items);
  });

  app.get('/cash-entries', async (req, res) => {
    try {
      res.json(await dbAll('SELECT * FROM cash_entries ORDER BY date DESC, id DESC'));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/cash-entries', async (req, res) => {
    const body = req.body || {};
    if (money(body.amount) <= 0) return res.status(400).json({ error: 'Montant requis' });
    try {
      const reference = await nextRef('cash_entries', 'ENC');
      const result = await dbRun(
        `INSERT INTO cash_entries (reference, date, amount, currency, mode, sale_id, invoice_id, repair_id, client, site, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          reference,
          body.date || new Date().toISOString().slice(0, 10),
          money(body.amount),
          currencyOf(body.currency),
          body.mode || '',
          body.sale_id || null,
          body.invoice_id || null,
          body.repair_id || null,
          body.client || '',
          SITES.includes(body.site) ? body.site : 'showroom',
          body.note || '',
        ]
      );
      const row = await dbGet('SELECT * FROM cash_entries WHERE id = ?', [result.lastID]);
      await log(req, 'encaissement', row.id, 'création');
      io.emit('cash:added', row);
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/cash-entries/:id', async (req, res) => {
    try {
      await dbRun('DELETE FROM cash_entries WHERE id = ?', [req.params.id]);
      await log(req, 'encaissement', req.params.id, 'suppression');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/shop-articles', async (req, res) => {
    try {
      const articles = await dbAll('SELECT * FROM shop_articles ORDER BY designation');
      const sales = await dbAll('SELECT article_id, SUM(quantity) AS sold FROM shop_sales GROUP BY article_id');
      const sold = Object.fromEntries(sales.map((s) => [String(s.article_id), s.sold]));
      res.json(articles.map((a) => ({ ...a, sold: sold[String(a.id)] || 0, remaining: money(a.quantity) - money(sold[String(a.id)]) })));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/shop-articles', async (req, res) => {
    const body = req.body || {};
    if (!body.designation) return res.status(400).json({ error: 'Désignation requise' });
    try {
      const reference = body.reference || await nextRef('shop_articles', 'ART');
      const result = await dbRun(
        `INSERT INTO shop_articles (reference, designation, category, quantity, purchase_price, sale_price, currency, threshold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [reference, body.designation, body.category || '', money(body.quantity), money(body.purchase_price), money(body.sale_price), currencyOf(body.currency), money(body.threshold)]
      );
      const row = await dbGet('SELECT * FROM shop_articles WHERE id = ?', [result.lastID]);
      await log(req, 'article', row.id, 'création');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/shop-articles/:id', async (req, res) => {
    try {
      await dbRun('DELETE FROM shop_articles WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/shop-sales', async (req, res) => {
    try {
      res.json(await dbAll(`SELECT s.*, a.designation, a.reference AS article_reference
        FROM shop_sales s LEFT JOIN shop_articles a ON a.id = s.article_id
        ORDER BY s.id DESC`));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/shop-sales', async (req, res) => {
    const body = req.body || {};
    const qty = money(body.quantity);
    if (!body.article_id || qty <= 0) return res.status(400).json({ error: 'Article et quantité requis' });
    try {
      const article = await dbGet('SELECT * FROM shop_articles WHERE id = ?', [body.article_id]);
      if (!article) return res.status(404).json({ error: 'Article introuvable' });
      const sold = await dbGet('SELECT SUM(quantity) AS n FROM shop_sales WHERE article_id = ?', [article.id]);
      const remaining = money(article.quantity) - money(sold?.n);
      if (qty > remaining) return res.status(400).json({ error: 'Stock insuffisant' });
      const reference = await nextRef('shop_sales', 'BVT');
      const result = await dbRun(
        `INSERT INTO shop_sales (reference, date, article_id, quantity, unit_price, currency, client, site)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          reference,
          body.date || new Date().toISOString().slice(0, 10),
          article.id,
          qty,
          money(body.unit_price || article.sale_price),
          currencyOf(body.currency || article.currency),
          body.client || '',
          SITES.includes(body.site) ? body.site : 'showroom',
        ]
      );
      const row = await dbGet('SELECT * FROM shop_sales WHERE id = ?', [result.lastID]);
      await log(req, 'vente_article', row.id, 'création');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/staff', async (req, res) => {
    try {
      res.json(await dbAll('SELECT * FROM staff ORDER BY name'));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/staff', async (req, res) => {
    const body = req.body || {};
    if (!body.name) return res.status(400).json({ error: 'Nom requis' });
    try {
      const matricule = body.matricule || await nextRef('staff', 'EMP');
      const result = await dbRun(
        `INSERT INTO staff (matricule, name, job, hire_date, pay_mode, monthly_salary, day_rate, transport_day, currency, status, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matricule, body.name, body.job || '', body.hire_date || '', body.pay_mode || 'Mensuel',
          money(body.monthly_salary),
          money(body.monthly_salary) > 0 ? Math.round((money(body.monthly_salary) / 26) * 100) / 100 : money(body.day_rate),
          money(body.transport_day),
          currencyOf(body.currency), body.status || 'Actif', body.phone || '',
        ]
      );
      const row = await dbGet('SELECT * FROM staff WHERE id = ?', [result.lastID]);
      await log(req, 'personnel', row.id, 'création');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/staff/:id', async (req, res) => {
    try {
      await dbRun('DELETE FROM staff WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/attendance', async (req, res) => {
    try {
      const date = req.query.date || new Date().toISOString().slice(0, 10);
      const rows = await dbAll('SELECT * FROM attendance WHERE date = ?', [date]);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/attendance', async (req, res) => {
    const body = req.body || {};
    if (!body.staff_id || !body.date) return res.status(400).json({ error: 'Employé et date requis' });
    try {
      if (!body.code) {
        await dbRun('DELETE FROM attendance WHERE staff_id = ? AND date = ?', [body.staff_id, body.date]);
        return res.json({ success: true });
      }
      await dbRun(
        `INSERT INTO attendance (staff_id, date, code) VALUES (?, ?, ?)
         ON CONFLICT(staff_id, date) DO UPDATE SET code = excluded.code`,
        [body.staff_id, body.date, body.code]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/payroll', async (req, res) => {
    try {
      const month = req.query.month || new Date().toISOString().slice(0, 7);
      const people = await dbAll("SELECT * FROM staff WHERE status != 'Sorti'");
      const presence = await dbAll('SELECT * FROM attendance WHERE date LIKE ?', [`${month}%`]);
      const payments = await dbAll('SELECT * FROM payroll_payments WHERE month = ?', [month]);
      const paidByStaff = Object.fromEntries(payments.map((row) => [String(row.staff_id), row]));
      const paidCodes = new Set(['P', 'R', 'CP', 'M', 'MI', 'RP']);
      const transportCodes = new Set(['P', 'R', 'MI']);
      const rows = people.map((p) => {
        const days = presence.filter((x) => String(x.staff_id) === String(p.id));
        const paid = days.filter((x) => paidCodes.has(x.code)).length;
        const transport = days.filter((x) => transportCodes.has(x.code)).length;
        const rate = money(p.monthly_salary) > 0 ? money(p.monthly_salary) / 26 : money(p.day_rate);
        const salary = p.pay_mode === 'Journalier'
          ? paid * rate
          : money(p.monthly_salary) * Math.min(1, paid / 26);
        const transportDue = transport * money(p.transport_day);
        const payment = paidByStaff[String(p.id)] || {};
        const salaryPaid = money(payment.salary_paid);
        const transportPaid = money(payment.transport_paid);
        return {
          id: p.id,
          name: p.name,
          matricule: p.matricule,
          currency: p.currency || 'USD',
          pointed: days.length,
          paid,
          transportDays: transport,
          salary,
          transportDue,
          salaryPaid,
          transportPaid,
          total: salary + transportDue,
          rest: salary + transportDue - salaryPaid - transportPaid,
        };
      });
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/payroll-payments', async (req, res) => {
    const staffId = Number(req.body?.staff_id);
    const month = String(req.body?.month || '').slice(0, 7);
    if (!staffId || !month) return res.status(400).json({ error: 'Employé et mois requis' });
    try {
      await dbRun(
        `INSERT INTO payroll_payments (staff_id, month, salary_paid, transport_paid)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(staff_id, month) DO UPDATE SET salary_paid = excluded.salary_paid, transport_paid = excluded.transport_paid`,
        [staffId, month, money(req.body?.salary_paid), money(req.body?.transport_paid)]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/mail', async (req, res) => {
    try {
      res.json(await dbAll('SELECT * FROM mail_items ORDER BY due_date IS NULL, due_date, id DESC'));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/mail', async (req, res) => {
    const body = req.body || {};
    if (!body.subject) return res.status(400).json({ error: 'Objet requis' });
    try {
      const reference = await nextRef('mail_items', body.direction === 'Expédié' ? 'E' : 'R');
      const result = await dbRun(
        `INSERT INTO mail_items (reference, direction, date, correspondent, subject, nature, due_date, status, priority, owner, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          reference, body.direction || 'Reçu', body.date || new Date().toISOString().slice(0, 10),
          body.correspondent || '', body.subject, body.nature || '', body.due_date || '',
          body.status || 'Ouvert', body.priority || 'Normale', body.owner || '', body.notes || '',
        ]
      );
      const row = await dbGet('SELECT * FROM mail_items WHERE id = ?', [result.lastID]);
      await log(req, 'courrier', row.id, 'création');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/mail/:id', async (req, res) => {
    try {
      await dbRun('DELETE FROM mail_items WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/shop-sales/:id', async (req, res) => {
    try {
      await dbRun('DELETE FROM shop_sales WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/debts/:id', async (req, res) => {
    try {
      await dbRun('DELETE FROM debt_payments WHERE debt_id = ?', [req.params.id]);
      await dbRun('DELETE FROM debts WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/debts', async (req, res) => {
    try {
      const debts = await dbAll('SELECT * FROM debts ORDER BY id DESC');
      const payments = await dbAll('SELECT debt_id, currency, SUM(amount) AS paid FROM debt_payments GROUP BY debt_id, currency');
      res.json(debts.map((d) => {
        const paid = payments
          .filter((p) => String(p.debt_id) === String(d.id) && (p.currency || 'USD') === (d.currency || 'USD'))
          .reduce((sum, p) => sum + money(p.paid), 0);
        return { ...d, paid, balance: money(d.initial_amount) - paid };
      }));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/debts', async (req, res) => {
    const body = req.body || {};
    if (!body.person || money(body.initial_amount) <= 0) return res.status(400).json({ error: 'Personne et montant requis' });
    try {
      const reference = await nextRef('debts', 'CRE');
      const result = await dbRun(
        `INSERT INTO debts (reference, date, person, kind, initial_amount, currency, note, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [reference, body.date || new Date().toISOString().slice(0, 10), body.person, body.kind || 'Créance', money(body.initial_amount), currencyOf(body.currency), body.note || '', 'Ouvert']
      );
      const row = await dbGet('SELECT * FROM debts WHERE id = ?', [result.lastID]);
      await log(req, 'creance', row.id, 'création');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/debt-payments', async (req, res) => {
    const body = req.body || {};
    if (!body.debt_id || money(body.amount) <= 0) return res.status(400).json({ error: 'Dossier et montant requis' });
    try {
      const debt = await dbGet('SELECT * FROM debts WHERE id = ?', [body.debt_id]);
      if (!debt) return res.status(404).json({ error: 'Dossier introuvable' });
      if (currencyOf(body.currency) !== currencyOf(debt.currency)) {
        return res.status(400).json({ error: 'La devise doit être celle du dossier' });
      }
      const result = await dbRun(
        'INSERT INTO debt_payments (debt_id, date, amount, currency, mode, note) VALUES (?, ?, ?, ?, ?, ?)',
        [debt.id, body.date || new Date().toISOString().slice(0, 10), money(body.amount), currencyOf(debt.currency), body.mode || '', body.note || '']
      );
      const row = await dbGet('SELECT * FROM debt_payments WHERE id = ?', [result.lastID]);
      await log(req, 'remboursement', row.id, 'création');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/journal', async (req, res) => {
    try {
      res.json(await dbAll('SELECT * FROM journal ORDER BY id DESC LIMIT 200'));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/company', async (req, res) => {
    try {
      const row = await dbGet('SELECT * FROM company WHERE id = 1');
      res.json(row || {});
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/company', async (req, res) => {
    const b = req.body || {};
    try {
      await dbRun(
        `INSERT INTO company (id, name, legal_name, capital, slogan, phone, email, website, address, rccm, idnat, tax_number)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, legal_name=excluded.legal_name, capital=excluded.capital, slogan=excluded.slogan,
           phone=excluded.phone, email=excluded.email, website=excluded.website, address=excluded.address,
           rccm=excluded.rccm, idnat=excluded.idnat, tax_number=excluded.tax_number`,
        [b.name || '', b.legal_name || '', b.capital || '', b.slogan || '', b.phone || '', b.email || '', b.website || '', b.address || '', b.rccm || '', b.idnat || '', b.tax_number || '']
      );
      res.json(await dbGet('SELECT * FROM company WHERE id = 1'));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/attachments', async (req, res) => {
    try {
      const { entity, entity_id: entityId } = req.query;
      if (!entity || !entityId) return res.json([]);
      res.json(await dbAll('SELECT id, entity, entity_id, name, path, mime, createdAt FROM attachments WHERE entity = ? AND entity_id = ? ORDER BY id DESC', [entity, String(entityId)]));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/attachments', async (req, res) => {
    const { entity, entity_id: entityId, name, mime, fileContent } = req.body || {};
    if (!entity || !entityId || !fileContent || !name) return res.status(400).json({ error: 'Fichier incomplet' });
    try {
      const safeName = `${Date.now()}-${String(name).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const absolute = path.join(__dirname, 'uploads', safeName);
      fs.writeFileSync(absolute, Buffer.from(fileContent, 'base64'));
      const result = await dbRun(
        'INSERT INTO attachments (entity, entity_id, name, path, mime) VALUES (?, ?, ?, ?, ?)',
        [entity, String(entityId), name, `/uploads/${safeName}`, mime || '']
      );
      const row = await dbGet('SELECT * FROM attachments WHERE id = ?', [result.lastID]);
      await log(req, 'fichier', row.id, 'ajout');
      res.status(201).json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/backup', async (req, res) => {
    const role = req.user?.role;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') return res.status(403).json({ error: 'Réservé à l\'administrateur' });
    try {
      const names = ['vehicles', 'sales', 'reservations', 'repairs', 'parts', 'invoices', 'transactions', 'daily_expenses', 'clients', 'cash_entries', 'shop_articles', 'shop_sales', 'staff', 'attendance', 'mail_items', 'debts', 'debt_payments', 'company', 'journal'];
      const dump = {};
      for (const name of names) {
        dump[name] = await dbAll(`SELECT * FROM ${name}`);
      }
      res.setHeader('Content-Disposition', 'attachment; filename="auto-rechange-sauvegarde.json"');
      res.json(dump);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { registerGarageOps };
