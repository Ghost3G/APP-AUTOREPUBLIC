const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  sanitizeUser,
  createAuthMiddleware,
  requireRoles,
  isBcryptHash,
} = require('./lib/auth');
const { registerGarageOps } = require('./garage-ops');
const { registerStock } = require('./stock');
const { userSite, viewSite, canonicalSite, registerSite } = require('./lib/scope');

function normalizeExpenseSite(site) {
  if (site === 'garage') return 'garage_limete';
  return canonicalSite(site);
}

function normalizeGarageSite(site) {
  if (site === 'garage') return 'garage_limete';
  const id = canonicalSite(site);
  return id && id !== 'showroom' ? id : null;
}

function normalizeInvoiceSite(site) {
  return canonicalSite(site) || (site === 'garage' ? 'garage_limete' : 'showroom');
}

function invoiceSiteCode(site) {
  const codes = {
    showroom: 'SH',
    garage_limete: 'GL',
    garage_gombe: 'GG',
    garage_lubumbashi: 'LB',
    garage_kolwezi: 'KZ',
  };
  const id = normalizeInvoiceSite(site);
  if (codes[id]) return codes[id];
  const slug = String(id).replace(/^site_/, '').replace(/[^a-z]/gi, '');
  return (slug.slice(0, 2) || 'ST').toUpperCase();
}

function buildInvoiceReference(docType, site) {
  const type = docType === 'proforma' ? 'PRO' : docType === 'location' ? 'LOC' : 'FAC';
  const year = new Date().getFullYear();
  return `${type}-${invoiceSiteCode(site)}-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function isBillableInvoice(docType) {
  return !docType || docType === 'facture';
}

const PORT = process.env.PORT || 3333;
const HOST = process.env.HOST || '0.0.0.0';
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'tmp');
const frontendOrigins = (process.env.FRONTEND_ORIGIN || '*')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
const corsOrigin = frontendOrigins.includes('*') ? '*' : frontendOrigins;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: '15mb' }));

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const uploadsDir = process.env.UPLOADS_DIR || path.join(dataDir, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

const dbPath = path.join(dataDir, 'auto_republic.sqlite3');
const seedPath = path.join(__dirname, 'seed', 'auto_republic.sqlite3');
if (!fs.existsSync(dbPath) && fs.existsSync(seedPath)) {
  fs.copyFileSync(seedPath, dbPath);
  console.log('Base de démonstration copiée vers', dbPath);
}

const db = new sqlite3.Database(dbPath);

// Initialize DB schema
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT DEFAULT 'password123',
    role TEXT,
    site_affectation TEXT
  )`);
  
  // Try to add password column if it doesn't exist
  db.run(`ALTER TABLE users ADD COLUMN password TEXT DEFAULT 'password123'`, (err) => {
    // Ignore error if column already exists
  });

  db.run(`CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT,
    model TEXT,
    year INTEGER,
    mileage INTEGER,
    vin TEXT,
    status TEXT,
    purchasePrice REAL,
    salePrice REAL,
    coverImage TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS repairs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    vehicle TEXT,
    client TEXT,
    technician TEXT,
    status TEXT,
    cost REAL,
    garage_site TEXT DEFAULT 'garage_limete',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`ALTER TABLE repairs ADD COLUMN garage_site TEXT DEFAULT 'garage_limete'`, () => {});
  db.run(`ALTER TABLE repairs ADD COLUMN client_phone TEXT`, () => {});
  db.run(`UPDATE repairs SET garage_site = 'garage_limete' WHERE garage_site IS NULL OR garage_site = ''`);

  db.run(`CREATE TABLE IF NOT EXISTS parts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    name TEXT,
    category TEXT,
    stock INTEGER,
    price REAL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS imports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    origin TEXT,
    quantity INTEGER,
    status TEXT,
    expectedAt TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    client TEXT,
    amount REAL,
    status TEXT,
    date TEXT,
    doc_type TEXT DEFAULT 'facture',
    site TEXT DEFAULT 'showroom',
    description TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`ALTER TABLE invoices ADD COLUMN doc_type TEXT DEFAULT 'facture'`, () => {});
  db.run(`ALTER TABLE invoices ADD COLUMN site TEXT DEFAULT 'showroom'`, () => {});
  db.run(`ALTER TABLE invoices ADD COLUMN description TEXT`, () => {});
  db.run(`ALTER TABLE invoices ADD COLUMN lines TEXT`, () => {});
  db.run(`ALTER TABLE invoices ADD COLUMN currency TEXT DEFAULT 'USD'`, () => {});

  db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    type TEXT,
    category TEXT,
    amount REAL,
    description TEXT,
    date TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS daily_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    site TEXT NOT NULL CHECK(site IN ('showroom', 'garage_limete', 'garage_gombe')),
    category TEXT,
    amount REAL NOT NULL,
    description TEXT,
    date TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Migration : ancien site unique « garage » → garage_limete / garage_gombe
  db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='daily_expenses'", (err, row) => {
    if (!row?.sql) return;
    const sql = row.sql;
    if (sql.includes("'garage'") && !sql.includes('garage_limete')) {
      db.serialize(() => {
        db.run(`CREATE TABLE daily_expenses_migrated (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          reference TEXT UNIQUE,
          site TEXT NOT NULL CHECK(site IN ('showroom', 'garage_limete', 'garage_gombe')),
          category TEXT,
          amount REAL NOT NULL,
          description TEXT,
          date TEXT,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        db.run(`INSERT INTO daily_expenses_migrated (id, reference, site, category, amount, description, date, createdAt)
          SELECT id, reference,
            CASE WHEN site = 'garage' THEN 'garage_limete' ELSE site END,
            category, amount, description, date, createdAt
          FROM daily_expenses`);
        db.run('DROP TABLE daily_expenses');
        db.run('ALTER TABLE daily_expenses_migrated RENAME TO daily_expenses');
      });
    } else {
      db.run(`UPDATE daily_expenses SET site = 'garage_limete' WHERE site = 'garage'`);
    }
    if (!sql.includes('garage_lubumbashi')) {
      db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS daily_expenses_sites (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          reference TEXT UNIQUE,
          site TEXT NOT NULL CHECK(site IN ('showroom', 'garage_limete', 'garage_gombe', 'garage_lubumbashi', 'garage_kolwezi')),
          category TEXT,
          amount REAL NOT NULL,
          description TEXT,
          date TEXT,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        db.run(`INSERT OR IGNORE INTO daily_expenses_sites (id, reference, site, category, amount, description, date, createdAt)
          SELECT id, reference, site, category, amount, description, date, createdAt FROM daily_expenses`);
        db.run('DROP TABLE daily_expenses');
        db.run('ALTER TABLE daily_expenses_sites RENAME TO daily_expenses');
      });
    }
  });

  db.run(`CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client TEXT,
    vehicle TEXT,
    date TEXT,
    time TEXT,
    status TEXT DEFAULT 'En attente',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS technicians (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    skills TEXT,
    workload INTEGER DEFAULT 0,
    status TEXT DEFAULT 'Disponible',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  [
    'employee_number TEXT',
    'department TEXT',
    'phone TEXT',
    'email TEXT',
    'site TEXT',
    'hire_date TEXT',
    'id_document TEXT',
    'address TEXT',
    "pay_mode TEXT DEFAULT 'Mensuel'",
    'monthly_salary REAL DEFAULT 0',
    'day_rate REAL DEFAULT 0',
    'transport_day REAL DEFAULT 0',
    "currency TEXT DEFAULT 'USD'",
    'contract TEXT',
    'observations TEXT',
    'photo TEXT',
  ].forEach((column) => db.run(`ALTER TABLE technicians ADD COLUMN ${column}`, () => {}));

  db.run(`CREATE TABLE IF NOT EXISTS transfers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    vehicle TEXT,
    origin TEXT,
    destination TEXT,
    status TEXT DEFAULT 'En planification',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    vehicle TEXT,
    client TEXT,
    amount REAL,
    date TEXT,
    status TEXT DEFAULT 'Conclue',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    vehicle TEXT,
    client TEXT,
    amount_paid REAL,
    total_price REAL,
    date TEXT,
    status TEXT DEFAULT 'Active',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT,
    email TEXT UNIQUE,
    status TEXT,
    lastActivity TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    type TEXT DEFAULT 'Contrat',
    vehicle TEXT,
    client TEXT,
    fileName TEXT,
    filePath TEXT,
    status TEXT DEFAULT 'Actif',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`ALTER TABLE documents ADD COLUMN filePath TEXT`, () => {});

  // Seed user if not exists
  db.get("SELECT COUNT(*) AS count FROM users", (err, row) => {
    if (row && row.count === 0) {
      db.run(`INSERT INTO users (name, email, password, role, site_affectation) VALUES 
        ('Admin', 'admin@autorechange.com', 'password123', 'ADMIN', 'Tous'),
        ('Réception Showroom', 'reception@autorechange.com', 'password123', 'RECEPTIONNISTE', 'Showroom'),
        ('Technicien Garage', 'tech@autorechange.com', 'password123', 'TECHNICIEN', 'Garage Limete')
      `);
    }
  });

  // Aligner l'email admin avec l'interface de connexion
  db.run(
    `UPDATE users SET email = REPLACE(email, '@autorepublic.com', '@autorechange.com') WHERE email LIKE '%@autorepublic.com'`
  );
  db.run(
    `UPDATE users SET email = 'admin@autorechange.com' WHERE email = 'admin@example.com'`
  );
  db.run(
    `INSERT OR IGNORE INTO users (name, email, password, role, site_affectation) VALUES
      ('Admin', 'admin@autorechange.com', 'password123', 'ADMIN', 'Tous')`
  );

  db.run(`UPDATE users SET role = 'RECEPTIONNISTE' WHERE UPPER(role) = 'AGENT'`);
  db.run(`UPDATE users SET site_affectation = 'showroom' WHERE LOWER(site_affectation) = 'showroom'`);
  db.run(`UPDATE users SET site_affectation = 'garage_limete' WHERE site_affectation IN ('Garage Limete', 'Garage')`);
  db.run(`UPDATE users SET site_affectation = 'garage_gombe' WHERE site_affectation IN ('Garage Gombe', 'Kimpwanza')`);
  db.run(
    `INSERT OR IGNORE INTO users (name, email, password, role, site_affectation) VALUES
      ('Admin Gombe', 'admin.gombe@autorechange.com', 'password123', 'ADMIN_SITE', 'showroom'),
      ('Admin Limete', 'admin.limete@autorechange.com', 'password123', 'ADMIN_SITE', 'garage_limete'),
      ('Admin Kimpwanza', 'admin.kimpwanza@autorechange.com', 'password123', 'ADMIN_SITE', 'garage_gombe'),
      ('Admin Lubumbashi', 'admin.lubumbashi@autorechange.com', 'password123', 'ADMIN_SITE', 'garage_lubumbashi'),
      ('Admin Kolwezi', 'admin.kolwezi@autorechange.com', 'password123', 'ADMIN_SITE', 'garage_kolwezi')`
  );

  // Seed vehicles if not exists
  db.get("SELECT COUNT(*) AS count FROM vehicles", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO vehicles (brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      stmt.run('Toyota', 'Land Cruiser 300', 2023, 15000, 'JTMCR9JAXN00012345', 'disponible', 75000, 95000, '/images/cars/land_cruiser.png');
      stmt.run('Nissan', 'Patrol', 2022, 20000, 'JN8AY2NE0X9304567', 'disponible', 45000, 64000, '/images/cars/nissan_patrol.png');
      stmt.finalize();
    }
  });

  // Seed repairs if not exists
  db.get("SELECT COUNT(*) AS count FROM repairs", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO repairs (reference, vehicle, client, technician, status, cost, garage_site) VALUES (?, ?, ?, ?, ?, ?, ?)`);
      stmt.run('OT-2024-0158', 'Nissan Patrol', 'John Doe', 'Pierre M.', 'Diagnostic', 0, 'garage_limete');
      stmt.run('OT-2024-0157', 'Toyota Prado', 'Alain Kabeya', 'David K.', 'En cours', 450, 'garage_limete');
      stmt.run('OT-2024-0156', 'Range Rover Sport', 'Patrick Lubaki', 'Dave R.', 'En cours', 320, 'garage_gombe');
      stmt.run('OT-2024-0155', 'Mercedes GLE 350', 'Grace M.', 'Pierre M.', 'Attente pièces', 0, 'garage_gombe');
      stmt.finalize();
    }
  });

  // Seed parts
  db.get("SELECT COUNT(*) AS count FROM parts", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO parts (reference, name, category, stock, price) VALUES (?, ?, ?, ?, ?)`);
      stmt.run('BRC-567', 'Plaquettes frein avant', 'Freinage', 9, 25.0);
      stmt.run('ALY-901', 'Support moteur avant', 'Moteur', 12, 45.0);
      stmt.run('OIL-120', 'Huile moteur 5W30', 'Lubrifiants', 5, 18.0);
      stmt.finalize();
    }
  });

  // Seed imports
  db.get("SELECT COUNT(*) AS count FROM imports", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO imports (reference, origin, quantity, status, expectedAt) VALUES (?, ?, ?, ?, ?)`);
      stmt.run('IMP-2024-001', 'Dubai', 12, 'En transit', '15 Oct 2024');
      stmt.run('IMP-2024-002', 'Europe', 5, 'Dédouanement', '22 Oct 2024');
      stmt.finalize();
    }
  });

  // Seed invoices
  db.get("SELECT COUNT(*) AS count FROM invoices", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO invoices (reference, client, amount, status, date) VALUES (?, ?, ?, ?, ?)`);
      stmt.run('INV-2024-001', 'John Doe', 450.00, 'Payée', '12 Oct 2024');
      stmt.run('INV-2024-002', 'Entreprise ABC', 12500.00, 'En attente', '14 Oct 2024');
      stmt.finalize();
    }
  });

  // Seed clients
  db.get("SELECT COUNT(*) AS count FROM clients", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO clients (name, phone, email, status, lastActivity) VALUES (?, ?, ?, ?, ?)`);
      stmt.run('John Doe', '+33 6 12 34 56 78', 'john@example.com', 'Actif', 'Aujourd\'hui');
      stmt.run('Entreprise ABC', '+33 7 89 01 23 45', 'contact@abc.com', 'Actif', 'Hier');
      stmt.finalize();
    }
  });

  // Seed transactions
  db.get("SELECT COUNT(*) AS count FROM transactions", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO transactions (reference, type, category, amount, description, date) VALUES (?, ?, ?, ?, ?, ?)`);
      stmt.run('TRX-2024-001', 'Entrée', 'Vente', 95000.00, 'Vente Toyota Land Cruiser', '10 Oct 2024');
      stmt.run('TRX-2024-002', 'Sortie', 'Achat', 45000.00, 'Achat Nissan Patrol', '11 Oct 2024');
      stmt.finalize();
    }
  });
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Authentification requise'));
  }
  try {
    socket.auth = verifyToken(token);
    next();
  } catch {
    next(new Error('Token invalide'));
  }
});

// Real-time tracking
const connectedAgents = new Set();

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('agent:login', (userData) => {
    if (!userData?.email) return;
    console.log('Agent logged in:', userData.email);
    socket.agentEmail = userData.email;
    connectedAgents.add(userData.email);
    io.emit('agent:status_update', Array.from(connectedAgents));
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    if (socket.agentEmail) {
      connectedAgents.delete(socket.agentEmail);
      io.emit('agent:status_update', Array.from(connectedAgents));
    }
  });
});

// Helper function for DB queries
const dbAll = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

const authenticate = createAuthMiddleware(dbGet);
app.use(authenticate);

app.get('/', (_req, res) => {
  const web = process.env.FRONTEND_ORIGIN || 'https://autorechange-web.onrender.com';
  res.json({
    ok: true,
    service: 'autorechange-api',
    message: 'Ceci est l’API. Ouvrez le site web pour vous connecter.',
    web,
  });
});

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'autorechange-api' });
});

async function migratePlaintextPasswords() {
  try {
    const users = await dbAll('SELECT id, password FROM users');
    for (const user of users) {
      if (user.password && !isBcryptHash(user.password)) {
        const hashed = await hashPassword(user.password);
        await dbRun('UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);
      }
    }
  } catch (err) {
    console.error('Password migration error:', err.message);
  }
}

migratePlaintextPasswords();

// --- AUTH ROUTES ---
const LOGIN_EMAIL_ALIASES = {
  'admin@example.com': 'admin@autorechange.com',
};

app.post('/auth/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  try {
    const resolvedEmail = (LOGIN_EMAIL_ALIASES[email] || email).replace(
      /@autorepublic\.com$/i,
      '@autorechange.com'
    );
    const user = await dbGet('SELECT * FROM users WHERE LOWER(email) = ?', [resolvedEmail]);
    if (!user) return res.status(401).json({ error: 'Utilisateur introuvable' });

    const valid = await verifyPassword(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Mot de passe incorrect' });

    if (!isBcryptHash(user.password)) {
      const hashed = await hashPassword(password);
      await dbRun('UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user), type: 'bearer' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/auth/me', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
  res.json({ user: req.user });
});

app.post('/auth/logout', (req, res) => {
  res.json({ success: true });
});

app.get('/users', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const mine = userSite(req.user);
    const users = mine
      ? await dbAll("SELECT id, name, email, role, site_affectation FROM users WHERE site_affectation = ?", [mine])
      : await dbAll("SELECT id, name, email, role, site_affectation FROM users");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function assignmentError(role, siteValue, excludeId) {
  const normalizedRole = String(role || 'RECEPTIONNISTE').toUpperCase();
  if (normalizedRole === 'ADMIN' || normalizedRole === 'SUPER_ADMIN') {
    const others = await dbGet(
      "SELECT COUNT(*) AS n FROM users WHERE role IN ('ADMIN', 'SUPER_ADMIN') AND id != ?",
      [excludeId || 0]
    );
    if ((others?.n || 0) > 0) return "Un seul administrateur pour toute l'application";
    return null;
  }
  if (normalizedRole === 'ADMIN_SITE') {
    const site = canonicalSite(siteValue);
    if (!site) return 'Choisissez le site de cet administrateur';
    const others = await dbGet(
      "SELECT COUNT(*) AS n FROM users WHERE role = 'ADMIN_SITE' AND site_affectation = ? AND id != ?",
      [site, excludeId || 0]
    );
    if ((others?.n || 0) > 0) return 'Ce site a déjà un administrateur';
  }
  return null;
}

function storedSite(role, siteValue) {
  const normalizedRole = String(role || '').toUpperCase();
  if (normalizedRole === 'ADMIN' || normalizedRole === 'SUPER_ADMIN') return 'Tous';
  return canonicalSite(siteValue) || siteValue || 'showroom';
}

app.post('/users', requireRoles('SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'), async (req, res) => {
  const { name, email, role, site_affectation, site, password } = req.body;
  const mine = userSite(req.user);
  let roleValue = role || 'RECEPTIONNISTE';
  if (mine && (roleValue === 'ADMIN' || roleValue === 'SUPER_ADMIN')) {
    return res.status(403).json({ error: "Seul l'administrateur de l'application peut créer ce rôle" });
  }
  const siteValue = mine || storedSite(roleValue, site_affectation || site);
  try {
    const problem = await assignmentError(roleValue, siteValue);
    if (problem) return res.status(400).json({ error: problem });
    const hashed = await hashPassword(password || 'password123');
    const result = await dbRun(
      `INSERT INTO users (name, email, password, role, site_affectation) VALUES (?, ?, ?, ?, ?)`,
      [name, email, hashed, roleValue, siteValue]
    );
    const newUser = await dbGet("SELECT id, name, email, role, site_affectation FROM users WHERE id = ?", [result.lastID]);
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/users/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'), async (req, res) => {
  try {
    const mine = userSite(req.user);
    const target = await dbGet('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!target) return res.status(404).json({ error: 'Utilisateur introuvable' });
    if (mine && (target.role === 'ADMIN' || target.role === 'SUPER_ADMIN' || canonicalSite(target.site_affectation) !== mine)) {
      return res.status(403).json({ error: 'Vous ne pouvez pas modifier un autre site' });
    }
    await dbRun("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/users/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'), async (req, res) => {
  const { name, email, role, site, site_affectation, password, status } = req.body;
  try {
    const existing = await dbGet('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Utilisateur introuvable' });
    const mine = userSite(req.user);
    if (mine && (existing.role === 'ADMIN' || existing.role === 'SUPER_ADMIN' || canonicalSite(existing.site_affectation) !== mine)) {
      return res.status(403).json({ error: 'Vous ne pouvez pas modifier un autre site' });
    }

    const roleValue = mine && (role === 'ADMIN' || role === 'SUPER_ADMIN') ? existing.role : (role || existing.role);
    const siteValue = mine || storedSite(roleValue, site_affectation || site || existing.site_affectation);
    const problem = await assignmentError(roleValue, siteValue, existing.id);
    if (problem) return res.status(400).json({ error: problem });

    if (password) {
      const hashed = await hashPassword(password);
      await dbRun(
        'UPDATE users SET name = ?, email = ?, role = ?, site_affectation = ?, password = ? WHERE id = ?',
        [name || existing.name, email || existing.email, roleValue, siteValue, hashed, req.params.id]
      );
    } else {
      await dbRun(
        'UPDATE users SET name = ?, email = ?, role = ?, site_affectation = ? WHERE id = ?',
        [name || existing.name, email || existing.email, roleValue, siteValue, req.params.id]
      );
    }

    const updated = await dbGet(
      'SELECT id, name, email, role, site_affectation FROM users WHERE id = ?',
      [req.params.id]
    );
    io.emit('user:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/setup', async (req, res) => {
  try {
    const row = await dbGet('SELECT COUNT(*) AS count FROM users');
    if (row && row.count > 0) {
      return res.status(400).json({
        success: false,
        message: 'La base de données est déjà configurée',
      });
    }

    const hashed = await hashPassword('password123');
    await dbRun(
      `INSERT INTO users (name, email, password, role, site_affectation) VALUES (?, ?, ?, ?, ?)`,
      ['Administrateur', 'admin@autorechange.com', hashed, 'SUPER_ADMIN', 'Tous']
    );

    res.status(201).json({
      success: true,
      message: 'Base de données initialisée avec succès',
      data: { adminUser: { email: 'admin@autorechange.com', role: 'SUPER_ADMIN' } },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/users/active', (req, res) => {
  res.json(Array.from(connectedAgents));
});

// --- DASHBOARD ROUTE ---
app.get('/dashboard', async (req, res) => {
  try {
    const mine = viewSite(req);
    const vehicleWhere = !mine
      ? "(site IS NULL OR site = '' OR site NOT LIKE 'garage%')"
      : mine === 'showroom'
        ? "(site IS NULL OR site = '' OR site NOT LIKE 'garage%')"
        : 'site = ?';
    const vehicleParams = mine && mine !== 'showroom' ? [mine] : [];
    const repairWhere = !mine ? '1=1' : mine === 'showroom' ? '0' : 'garage_site = ?';
    const repairParams = mine && mine !== 'showroom' ? [mine] : [];
    const invoiceWhere = mine ? 'AND site = ?' : '';
    const invoiceParams = mine ? [mine] : [];

    const { totalVehiclesShowroom } = await dbGet(`SELECT COUNT(*) AS totalVehiclesShowroom FROM vehicles WHERE status = 'disponible' AND ${vehicleWhere}`, vehicleParams);
    const { totalVehiclesGarage } = await dbGet(`SELECT COUNT(*) AS totalVehiclesGarage FROM repairs WHERE status != 'Terminé' AND ${repairWhere}`, repairParams);
    const { totalRepairs } = await dbGet(`SELECT COUNT(*) AS totalRepairs FROM repairs WHERE status = 'En cours' AND ${repairWhere}`, repairParams);
    const { unpaidInvoicesCount, unpaidInvoicesAmount } = await dbGet(`SELECT COUNT(*) AS unpaidInvoicesCount, SUM(amount) AS unpaidInvoicesAmount FROM invoices WHERE status IN ('Impayée', 'Relance') AND (doc_type IS NULL OR doc_type = 'facture') ${invoiceWhere}`, invoiceParams);
    const { monthlyRevenue } = await dbGet("SELECT SUM(amount) AS monthlyRevenue FROM transactions WHERE type = 'Entrée'");
    const { readyVehicles } = await dbGet(`SELECT COUNT(*) AS readyVehicles FROM vehicles WHERE status = 'reserve' AND ${vehicleWhere}`, vehicleParams);

    const recentVehicles = await dbAll(`SELECT * FROM vehicles WHERE ${vehicleWhere} ORDER BY id DESC LIMIT 5`, vehicleParams);
    const recentRepairs = await dbAll(`SELECT * FROM repairs WHERE ${repairWhere} ORDER BY id DESC LIMIT 5`, repairParams);
    const unpaidList = await dbAll(
      `SELECT reference, client, amount FROM invoices WHERE status IN ('Impayée', 'Relance') AND (doc_type IS NULL OR doc_type = 'facture') ${invoiceWhere} ORDER BY id DESC LIMIT 5`,
      invoiceParams
    );
    let lowStock = [];
    try {
      const stockWhere = mine ? 'AND s.site = ?' : '';
      lowStock = await dbAll(
        `SELECT p.name, s.quantity AS stock, s.site FROM part_stocks s JOIN parts p ON p.id = s.part_id WHERE s.quantity <= COALESCE(p.min_stock, 5) ${stockWhere} ORDER BY s.quantity ASC LIMIT 5`,
        mine ? [mine] : []
      );
    } catch {
      lowStock = await dbAll('SELECT name, stock FROM parts WHERE stock <= 5 ORDER BY stock ASC LIMIT 5');
    }
    const todayAppointments = await dbGet(
      "SELECT COUNT(*) AS count FROM appointments WHERE date = ?",
      [new Date().toISOString().slice(0, 10)]
    );

    const activities = [];
    recentVehicles.slice(0, 3).forEach((v) => {
      activities.push({
        id: `v-${v.id}`,
        time: 'Récent',
        message: `Véhicule ${v.brand} ${v.model} — ${v.status}`,
        type: 'vehicle',
      });
    });
    recentRepairs.slice(0, 2).forEach((r) => {
      activities.push({
        id: `r-${r.id}`,
        time: 'Récent',
        message: `OT ${r.reference} — ${r.status}`,
        type: 'work',
      });
    });

    const alerts = [];
    if ((unpaidInvoicesCount || 0) > 0) {
      alerts.push({ id: 'al-unpaid', message: `${unpaidInvoicesCount} facture(s) impayée(s)`, severity: 'orange', href: '/facturation' });
    }
    if (lowStock.length > 0) {
      alerts.push({ id: 'al-stock', message: `Stock faible (${lowStock.length} pièce(s))`, severity: 'red', href: '/stock' });
    }
    if ((todayAppointments?.count || 0) > 0) {
      alerts.push({ id: 'al-rdv', message: `${todayAppointments.count} rendez-vous aujourd'hui`, severity: 'blue', href: '/rendezvous' });
    }
    
    res.json({
      stats: {
        totalVehiclesShowroom: totalVehiclesShowroom || 0,
        totalVehiclesGarage: totalVehiclesGarage || 0,
        totalRepairs: totalRepairs || 0,
        unpaidInvoicesCount: unpaidInvoicesCount || 0,
        unpaidInvoicesAmount: unpaidInvoicesAmount || 0,
        monthlyRevenue: monthlyRevenue || 0,
        readyVehicles: readyVehicles || 0,
      },
      recentVehicles,
      recentRepairs,
      activities,
      alerts,
      unpaidInvoices: unpaidList,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/showroom/stats', async (req, res) => {
  try {
    const viewed = viewSite(req);
    if (viewed && viewed !== 'showroom') return res.json({ total: 0, disponible: 0, reserve: 0, vendu: 0 });
    const showroom = "(site IS NULL OR site = '' OR site NOT LIKE 'garage%')";
    const total = (await dbGet(`SELECT COUNT(*) AS value FROM vehicles WHERE ${showroom}`))?.value || 0;
    const disponible = (await dbGet(`SELECT COUNT(*) AS value FROM vehicles WHERE status = 'disponible' AND ${showroom}`))?.value || 0;
    const reserve = (await dbGet(`SELECT COUNT(*) AS value FROM vehicles WHERE status = 'reserve' AND ${showroom}`))?.value || 0;
    const vendu = (await dbGet(`SELECT COUNT(*) AS value FROM vehicles WHERE status = 'vendu' AND ${showroom}`))?.value || 0;
    res.json({ total, disponible, reserve, vendu });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/garage/stats', async (req, res) => {
  try {
    const viewed = viewSite(req);
    if (viewed === 'showroom') return res.json({ repairsEnCours: 0, technicians: 0, ready: 0, site: viewed });
    const site = (viewed && viewed.startsWith('garage') ? viewed : null) || normalizeGarageSite(req.query.garage_site) || 'garage_limete';
    const repairsEnCours = (await dbGet(
      "SELECT COUNT(*) AS value FROM repairs WHERE (garage_site = ? OR (? = 'garage_limete' AND garage_site IS NULL)) AND status != 'Terminé'",
      [site, site]
    ))?.value || 0;
    const technicians = (await dbGet("SELECT COUNT(*) AS value FROM technicians WHERE status = 'Disponible'"))?.value || 0;
    const ready = (await dbGet(
      "SELECT COUNT(*) AS value FROM repairs WHERE (garage_site = ? OR (? = 'garage_limete' AND garage_site IS NULL)) AND status IN ('Terminé', 'Prêt')",
      [site, site]
    ))?.value || 0;
    res.json({ repairsEnCours, technicians, ready, site });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const DEMO_REVENUE_CHART = {
  data: [
    { month: 'Juin', showroom: 18500, garage_limete: 5200, garage_gombe: 3000, garage: 8200, total: 26700 },
    { month: 'Juil', showroom: 22100, garage_limete: 6100, garage_gombe: 3700, garage: 9800, total: 31900 },
    { month: 'Août', showroom: 19800, garage_limete: 5700, garage_gombe: 3400, garage: 9100, total: 28900 },
    { month: 'Sept', showroom: 24200, garage_limete: 7000, garage_gombe: 4200, garage: 11200, total: 35400 },
    { month: 'Oct', showroom: 26400, garage_limete: 7600, garage_gombe: 4500, garage: 12100, total: 38500 },
    { month: 'Nov', showroom: 28100, garage_limete: 8200, garage_gombe: 4800, garage: 13000, total: 41100 },
    { month: 'Déc', showroom: 25200, garage_limete: 7200, garage_gombe: 4300, garage: 11500, total: 36700 },
    { month: 'Jan', showroom: 30200, garage_limete: 8900, garage_gombe: 5300, garage: 14200, total: 44400 },
    { month: 'Fév', showroom: 27500, garage_limete: 8000, garage_gombe: 4800, garage: 12800, total: 40300 },
    { month: 'Mars', showroom: 31800, garage_limete: 9400, garage_gombe: 5700, garage: 15100, total: 46900 },
    { month: 'Avr', showroom: 29100, garage_limete: 8500, garage_gombe: 5100, garage: 13600, total: 42700 },
    { month: 'Mai', showroom: 28500, garage_limete: 8800, garage_gombe: 5200, garage: 14000, total: 42500 },
  ],
  totals: { showroom: 28500, garage_limete: 8200, garage_gombe: 5800, garage: 14000, general: 42500 },
};

app.get('/dashboard/revenue-chart', async (req, res) => {
  try {
    const monthSlots = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
      monthSlots.push({ key, label: label.charAt(0).toUpperCase() + label.slice(1) });
    }

    const safeAll = async (sql) => {
      try { return await dbAll(sql); } catch (err) { return []; }
    };
    const salesRows = await safeAll(
      `SELECT strftime('%Y-%m', COALESCE(NULLIF(date, ''), createdAt)) AS month, SUM(amount) AS total
       FROM sales GROUP BY month`
    );

    const invoiceSiteRows = await safeAll(
      `SELECT site, strftime('%Y-%m', COALESCE(NULLIF(date, ''), createdAt)) AS month, SUM(amount) AS total
       FROM invoices WHERE doc_type IS NULL OR doc_type = 'facture' GROUP BY site, month`
    );
    const repairSiteRows = await safeAll(
      `SELECT garage_site, strftime('%Y-%m', createdAt) AS month, SUM(cost) AS total
       FROM repairs GROUP BY garage_site, month`
    );

    const salesMap = Object.fromEntries(salesRows.filter((r) => r.month).map((r) => [r.month, r.total || 0]));
    const limeteInvoiceMap = {};
    const gombeInvoiceMap = {};
    invoiceSiteRows.forEach((r) => {
      if (!r.month) return;
      const site = normalizeInvoiceSite(r.site);
      if (site === 'garage_gombe') gombeInvoiceMap[r.month] = (gombeInvoiceMap[r.month] || 0) + (r.total || 0);
      else if (site !== 'showroom') limeteInvoiceMap[r.month] = (limeteInvoiceMap[r.month] || 0) + (r.total || 0);
    });
    repairSiteRows.forEach((r) => {
      if (!r.month) return;
      const site = r.garage_site || 'garage_limete';
      if (site === 'garage_gombe') gombeInvoiceMap[r.month] = (gombeInvoiceMap[r.month] || 0) + (r.total || 0);
      else limeteInvoiceMap[r.month] = (limeteInvoiceMap[r.month] || 0) + (r.total || 0);
    });

    const expenseRows = await safeAll(
      `SELECT site, strftime('%Y-%m', COALESCE(NULLIF(date, ''), createdAt)) AS month, SUM(amount) AS total
       FROM daily_expenses GROUP BY site, month`
    );
    const showroomExpenseMap = {};
    const limeteExpenseMap = {};
    const gombeExpenseMap = {};
    expenseRows.forEach((r) => {
      if (!r.month) return;
      if (r.site === 'showroom') showroomExpenseMap[r.month] = r.total || 0;
      if (r.site === 'garage_limete' || r.site === 'garage') limeteExpenseMap[r.month] = (limeteExpenseMap[r.month] || 0) + (r.total || 0);
      if (r.site === 'garage_gombe') gombeExpenseMap[r.month] = r.total || 0;
    });

    const data = monthSlots.map(({ key, label }) => {
      const showroomGross = Math.round(salesMap[key] || 0);
      const showroomExpenses = Math.round(showroomExpenseMap[key] || 0);
      const limeteExpenses = Math.round(limeteExpenseMap[key] || 0);
      const gombeExpenses = Math.round(gombeExpenseMap[key] || 0);
      const showroom = Math.max(0, showroomGross - showroomExpenses);
      const garage_limete = Math.max(0, Math.round(limeteInvoiceMap[key] || 0) - limeteExpenses);
      const garage_gombe = Math.max(0, Math.round(gombeInvoiceMap[key] || 0) - gombeExpenses);
      const garage = garage_limete + garage_gombe;
      return { month: label, showroom, garage_limete, garage_gombe, garage, total: showroom + garage };
    });

    const totalShowroom = data.reduce((s, d) => s + d.showroom, 0);
    const totalLimete = data.reduce((s, d) => s + d.garage_limete, 0);
    const totalGombe = data.reduce((s, d) => s + d.garage_gombe, 0);
    const totalGarage = totalLimete + totalGombe;

    if (totalShowroom + totalGarage === 0) {
      return res.json({ ...DEMO_REVENUE_CHART, source: 'demo' });
    }

    res.json({
      data,
      totals: {
        showroom: totalShowroom,
        garage_limete: totalLimete,
        garage_gombe: totalGombe,
        garage: totalGarage,
        general: totalShowroom + totalGarage,
      },
      source: 'live',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- VEHICLES ROUTES ---
app.get('/vehicles', async (req, res) => {
  try {
    let vehicles = await dbAll("SELECT * FROM vehicles ORDER BY id DESC");
    const mine = viewSite(req);
    if (mine === 'showroom') vehicles = vehicles.filter((v) => !String(v.site || '').startsWith('garage'));
    else if (mine) vehicles = vehicles.filter((v) => v.site === mine);
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function nullableNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

app.post('/vehicles', async (req, res) => {
  const { brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage, currency, origin, vehicle_type, condition_state, color, fuel, supplier, entry_date, reserved, keys_count, checklist, observations, site, etat_points, contenu } = req.body;
  try {
    const mine = viewSite(req);
    const storedSite = mine || site || 'garage_limete';
    const result = await dbRun(
      `INSERT INTO vehicles (brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage, currency, origin, vehicle_type, condition_state, color, fuel, supplier, entry_date, reserved, keys_count, checklist, observations, site, etat_points, contenu) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [brand, model, nullableNumber(year), nullableNumber(mileage), vin, status || 'disponible', nullableNumber(purchasePrice), nullableNumber(salePrice), coverImage || '', currency === 'CDF' ? 'CDF' : 'USD', origin || 'Achat Auto Republic', vehicle_type || '', condition_state || '', color || '', fuel || '', supplier || '', entry_date || new Date().toISOString().slice(0, 10), reserved ? 1 : 0, nullableNumber(keys_count), checklist || '', observations || '', storedSite, etat_points || '', contenu || '']
    );
    
    const newVehicle = await dbGet("SELECT * FROM vehicles WHERE id = ?", [result.lastID]);
    
    // Emit real-time event when a vehicle is added
    io.emit('vehicle:added', newVehicle);
    
    res.status(201).json(newVehicle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/vehicles/:id', async (req, res) => {
  try {
    const vehicle = await dbGet("SELECT * FROM vehicles WHERE id = ?", [req.params.id]);
    if (!vehicle) return res.status(404).json({ error: 'Not found' });
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/vehicles/:id', async (req, res) => {
  const { brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage, currency, origin, vehicle_type, condition_state, color, fuel, supplier, entry_date, reserved, keys_count, checklist, observations, site, etat_points, contenu } = req.body;
  try {
    const existing = await dbGet("SELECT * FROM vehicles WHERE id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const provided = (key, fallback) => (Object.prototype.hasOwnProperty.call(req.body, key) ? req.body[key] : fallback);
    await dbRun(
      `UPDATE vehicles SET brand = ?, model = ?, year = ?, mileage = ?, vin = ?, status = ?, purchasePrice = ?, salePrice = ?, coverImage = ?, currency = ?, origin = ?, vehicle_type = ?, condition_state = ?, color = ?, fuel = ?, supplier = ?, entry_date = ?, reserved = ?, keys_count = ?, checklist = ?, observations = ?, site = ?, etat_points = ?, contenu = ? WHERE id = ?`,
      [
        provided('brand', existing.brand),
        provided('model', existing.model),
        Object.prototype.hasOwnProperty.call(req.body, 'year') ? nullableNumber(year) : existing.year,
        Object.prototype.hasOwnProperty.call(req.body, 'mileage') ? nullableNumber(mileage) : existing.mileage,
        provided('vin', existing.vin),
        provided('status', existing.status),
        Object.prototype.hasOwnProperty.call(req.body, 'purchasePrice') ? nullableNumber(purchasePrice) : existing.purchasePrice,
        Object.prototype.hasOwnProperty.call(req.body, 'salePrice') ? nullableNumber(salePrice) : existing.salePrice,
        provided('coverImage', existing.coverImage),
        provided('currency', existing.currency ?? 'USD'),
        provided('origin', existing.origin),
        provided('vehicle_type', existing.vehicle_type),
        provided('condition_state', existing.condition_state),
        provided('color', existing.color),
        provided('fuel', existing.fuel),
        provided('supplier', existing.supplier),
        provided('entry_date', existing.entry_date),
        Object.prototype.hasOwnProperty.call(req.body, 'reserved') ? (reserved ? 1 : 0) : existing.reserved,
        Object.prototype.hasOwnProperty.call(req.body, 'keys_count') ? nullableNumber(keys_count) : existing.keys_count,
        provided('checklist', existing.checklist),
        provided('observations', existing.observations),
        provided('site', existing.site),
        provided('etat_points', existing.etat_points),
        provided('contenu', existing.contenu),
        req.params.id,
      ]
    );

    const updated = await dbGet("SELECT * FROM vehicles WHERE id = ?", [req.params.id]);
    io.emit('vehicle:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/vehicles/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM vehicles WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- REPAIRS ROUTES ---
app.get('/repairs', async (req, res) => {
  try {
    const mine = viewSite(req);
    if (mine === 'showroom') return res.json([]);
    const garageSite = mine && mine.startsWith('garage') ? mine : normalizeGarageSite(req.query.garage_site);
    let repairs;
    if (garageSite) {
      repairs = await dbAll('SELECT * FROM repairs ORDER BY id DESC');
      repairs = repairs.filter((r) => {
        const site = r.garage_site || 'garage_limete';
        return site === garageSite;
      });
    } else {
      repairs = await dbAll('SELECT * FROM repairs ORDER BY id DESC');
    }
    res.json(repairs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/repairs', async (req, res) => {
  const { reference, vehicle, client, technician, status, cost, garage_site, client_phone } = req.body;
  const mine = viewSite(req);
  if (mine === 'showroom') return res.status(403).json({ error: 'Ce site ne gère pas l\'atelier' });
  const site = mine && mine.startsWith('garage') ? mine : (normalizeGarageSite(garage_site) || 'garage_limete');
  try {
    const result = await dbRun(
      `INSERT INTO repairs (reference, vehicle, client, technician, status, cost, garage_site, client_phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reference || `OT-${Math.floor(1000 + Math.random() * 9000)}`,
        vehicle,
        client,
        technician,
        status || 'En attente',
        cost || 0,
        site,
        client_phone || '',
      ]
    );
    
    const newRepair = await dbGet("SELECT * FROM repairs WHERE id = ?", [result.lastID]);
    io.emit('repair:added', newRepair);
    
    res.status(201).json(newRepair);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/repairs/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM repairs WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/repairs/:id', async (req, res) => {
  const { vehicle, client, technician, status, cost, garage_site, client_phone } = req.body;
  try {
    const existing = await dbGet('SELECT * FROM repairs WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Réparation introuvable' });

    await dbRun(
      `UPDATE repairs SET vehicle = ?, client = ?, technician = ?, status = ?, cost = ?, garage_site = ?, client_phone = ? WHERE id = ?`,
      [
        vehicle ?? existing.vehicle,
        client ?? existing.client,
        technician ?? existing.technician,
        status ?? existing.status,
        cost ?? existing.cost,
        normalizeGarageSite(garage_site) || existing.garage_site || 'garage_limete',
        client_phone ?? existing.client_phone ?? '',
        req.params.id,
      ]
    );
    const updated = await dbGet('SELECT * FROM repairs WHERE id = ?', [req.params.id]);
    io.emit('repair:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- IMPORTS ROUTES ---
app.get('/imports', async (req, res) => {
  try {
    const imports = await dbAll("SELECT * FROM imports ORDER BY id DESC");
    res.json(imports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/imports', async (req, res) => {
  const { reference, origin, quantity, status, expectedAt } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO imports (reference, origin, quantity, status, expectedAt) VALUES (?, ?, ?, ?, ?)`,
      [reference || `IMP-${Math.floor(1000 + Math.random() * 9000)}`, origin, quantity || 1, status || 'En préparation', expectedAt || '']
    );
    const newImport = await dbGet("SELECT * FROM imports WHERE id = ?", [result.lastID]);
    io.emit('import:added', newImport);
    res.status(201).json(newImport);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/imports/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM imports WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- APPOINTMENTS ROUTES ---
app.get('/appointments', async (req, res) => {
  try {
    const appointments = await dbAll("SELECT * FROM appointments ORDER BY date ASC, time ASC");
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/appointments', async (req, res) => {
  const { client, vehicle, date, time, status } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO appointments (client, vehicle, date, time, status) VALUES (?, ?, ?, ?, ?)`,
      [client, vehicle, date, time, status || 'En attente']
    );
    const newAppointment = await dbGet("SELECT * FROM appointments WHERE id = ?", [result.lastID]);
    io.emit('appointment:added', newAppointment);
    res.status(201).json(newAppointment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/appointments/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM appointments WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TECHNICIANS ROUTES ---
function dailyRate(salary, fallback) {
  const amount = Number(salary) || 0;
  if (amount <= 0) return Number(fallback) || 0;
  return Math.round((amount / 26) * 100) / 100;
}

function employeePayload(body, site) {
  return [
    String(body.name || '').trim(),
    body.skills || '',
    Number(body.workload) || 0,
    body.status || 'Disponible',
    body.department || '',
    body.phone || '',
    body.email || '',
    site,
    body.hire_date || '',
    body.id_document || '',
    body.address || '',
    body.pay_mode || 'Mensuel',
    Number(body.monthly_salary) || 0,
    dailyRate(body.monthly_salary, body.day_rate),
    Number(body.transport_day) || 0,
    body.currency === 'CDF' ? 'CDF' : 'USD',
    body.contract || 'CDI',
    body.observations || '',
  ];
}

app.get('/technicians', async (req, res) => {
  try {
    const site = viewSite(req);
    const technicians = site
      ? await dbAll("SELECT * FROM technicians WHERE site = ? OR site = 'Tous' ORDER BY name ASC", [site])
      : await dbAll('SELECT * FROM technicians ORDER BY name ASC');
    res.json(technicians);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/technicians', async (req, res) => {
  const body = req.body || {};
  if (!String(body.name || '').trim()) return res.status(400).json({ error: 'Le nom est requis' });
  try {
    const own = userSite(req.user);
    const site = own || body.site || 'Tous';
    let number = String(body.employee_number || '').trim();
    if (!number) {
      const last = await dbGet('SELECT id FROM technicians ORDER BY id DESC LIMIT 1');
      number = `EMP-${String((last?.id || 0) + 1).padStart(4, '0')}`;
    }
    const values = employeePayload(body, site);
    values.splice(4, 0, number);
    values.push(body.photo || '');
    const result = await dbRun(
      `INSERT INTO technicians (
        name, skills, workload, status, employee_number, department, phone, email, site,
        hire_date, id_document, address, pay_mode, monthly_salary, day_rate, transport_day, currency, contract, observations, photo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      values
    );
    const newTechnician = await dbGet('SELECT * FROM technicians WHERE id = ?', [result.lastID]);
    io.emit('technician:added', newTechnician);
    res.status(201).json(newTechnician);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/technicians/:id', async (req, res) => {
  const body = req.body || {};
  if (!String(body.name || '').trim()) return res.status(400).json({ error: 'Le nom est requis' });
  try {
    const existing = await dbGet('SELECT * FROM technicians WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Employé introuvable' });
    const own = userSite(req.user);
    if (own && existing.site && existing.site !== 'Tous' && existing.site !== own) {
      return res.status(403).json({ error: 'Cet employé appartient à un autre site' });
    }
    const site = own || body.site || existing.site || 'Tous';
    const number = String(body.employee_number || '').trim() || existing.employee_number;
    await dbRun(
      `UPDATE technicians SET
        name = ?, skills = ?, workload = ?, status = ?, employee_number = ?, department = ?, phone = ?, email = ?, site = ?,
        hire_date = ?, id_document = ?, address = ?, pay_mode = ?, monthly_salary = ?, day_rate = ?, transport_day = ?, currency = ?, contract = ?, observations = ?, photo = ?
       WHERE id = ?`,
      [String(body.name).trim(), body.skills || '', Number(body.workload) || 0, body.status || 'Disponible', number, body.department || '', body.phone || '', body.email || '', site, body.hire_date || '', body.id_document || '', body.address || '', body.pay_mode || 'Mensuel', Number(body.monthly_salary) || 0, dailyRate(body.monthly_salary, body.day_rate), Number(body.transport_day) || 0, body.currency === 'CDF' ? 'CDF' : 'USD', body.contract || 'CDI', body.observations || '', body.photo || existing.photo || '', req.params.id]
    );
    const updated = await dbGet('SELECT * FROM technicians WHERE id = ?', [req.params.id]);
    io.emit('technician:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/technicians/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM technicians WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TRANSFERS ROUTES ---
app.get('/transfers', async (req, res) => {
  try {
    const transfers = await dbAll("SELECT * FROM transfers ORDER BY id DESC");
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/transfers', async (req, res) => {
  const { vehicle, origin, destination, status } = req.body;
  try {
    const reference = `TR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const result = await dbRun(
      `INSERT INTO transfers (reference, vehicle, origin, destination, status) VALUES (?, ?, ?, ?, ?)`,
      [reference, vehicle, origin, destination, status || 'En planification']
    );
    const newTransfer = await dbGet("SELECT * FROM transfers WHERE id = ?", [result.lastID]);
    io.emit('transfer:added', newTransfer);
    res.status(201).json(newTransfer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/transfers/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM transfers WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// --- SALES ROUTES ---
app.get('/sales', async (req, res) => {
  try {
    const sales = await dbAll("SELECT * FROM sales ORDER BY id DESC");
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/sales', async (req, res) => {
  const { vehicle, client, amount, date, status, currency, seller, phone, vehicle_id, ordered_vehicle, delivery_date } = req.body;
  try {
    const reference = `VNT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await dbRun(
      `INSERT INTO sales (reference, vehicle, client, amount, date, status, currency, seller, phone, vehicle_id, ordered_vehicle, delivery_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [reference, vehicle, client, amount, date, status || 'Conclue', currency === 'CDF' ? 'CDF' : 'USD', seller || '', phone || '', vehicle_id || null, ordered_vehicle || '', delivery_date || '']
    );
    const newSale = await dbGet("SELECT * FROM sales WHERE id = ?", [result.lastID]);
    io.emit('sale:added', newSale);
    res.status(201).json(newSale);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/sales/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM sales WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- RESERVATIONS ROUTES ---
app.get('/reservations', async (req, res) => {
  try {
    const reservations = await dbAll("SELECT * FROM reservations ORDER BY id DESC");
    res.json(reservations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/reservations', async (req, res) => {
  const { vehicle, client, amount_paid, total_price, date, status } = req.body;
  try {
    const reference = `RES-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await dbRun(
      `INSERT INTO reservations (reference, vehicle, client, amount_paid, total_price, date, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [reference, vehicle, client, amount_paid, total_price, date, status || 'Active']
    );
    const newReservation = await dbGet("SELECT * FROM reservations WHERE id = ?", [result.lastID]);
    io.emit('reservation:added', newReservation);
    res.status(201).json(newReservation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/reservations/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM reservations WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- STATS ROUTE ---
app.get('/stats', async (req, res) => {
  try {
    const sales = await dbAll("SELECT SUM(amount) as total FROM sales");
    const invoices = await dbAll("SELECT SUM(amount) as total FROM invoices WHERE doc_type IS NULL OR doc_type = 'facture'");
    const transactionsIn = await dbAll("SELECT SUM(amount) as total FROM transactions WHERE type = 'Entrée'");
    const transactionsOut = await dbAll("SELECT SUM(amount) as total FROM transactions WHERE type = 'Sortie'");
    const showroomExpenses = await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'showroom'");
    const limeteExpenses = await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'garage_limete'");
    const gombeExpenses = await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'garage_gombe'");
    const garageExpenseTotal = (limeteExpenses?.total || 0) + (gombeExpenses?.total || 0);

    const showroomGross = sales[0].total || 0;
    const garageGross = invoices[0].total || 0;
    const showroomExpenseTotal = showroomExpenses?.total || 0;

    res.json({
      showroomRevenue: showroomGross - showroomExpenseTotal,
      garageRevenue: garageGross - garageExpenseTotal,
      showroomGross,
      garageGross,
      showroomExpenses: showroomExpenseTotal,
      garageExpenses: garageExpenseTotal,
      garageLimeteExpenses: limeteExpenses?.total || 0,
      garageGombeExpenses: gombeExpenses?.total || 0,
      netProfit: (transactionsIn[0].total || 0) - (transactionsOut[0].total || 0),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// --- INVOICES ROUTES ---
app.get('/invoices', async (req, res) => {
  try {
    const { site, doc_type } = req.query;
    let sql = 'SELECT * FROM invoices WHERE 1=1';
    const params = [];
    const mine = viewSite(req);

    if (mine) {
      sql += ' AND site = ?';
      params.push(mine);
    } else if (site && site !== 'all') {
      sql += ' AND site = ?';
      params.push(normalizeInvoiceSite(String(site)));
    }
    if (doc_type === 'facture' || doc_type === 'proforma' || doc_type === 'location') {
      sql += ' AND doc_type = ?';
      params.push(doc_type);
    }

    sql += ' ORDER BY id DESC';
    const invoices = await dbAll(sql, params);
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/invoices', async (req, res) => {
  const { reference, client, amount, status, date, doc_type, site, description, currency, lines } = req.body;
  const mine = viewSite(req);
  const normalizedSite = mine || normalizeInvoiceSite(site);
  const normalizedDocType = doc_type === 'proforma' || doc_type === 'location' ? doc_type : 'facture';
  const defaultStatus = normalizedDocType === 'proforma' ? 'Proforma' : 'En attente';

  try {
    const result = await dbRun(
      `INSERT INTO invoices (reference, client, amount, status, date, doc_type, site, description, currency, lines) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reference || buildInvoiceReference(normalizedDocType, normalizedSite),
        client,
        amount || 0,
        status || defaultStatus,
        date || new Date().toISOString().slice(0, 10),
        normalizedDocType,
        normalizedSite,
        description || '',
        currency === 'CDF' ? 'CDF' : 'USD',
        lines || '',
      ]
    );
    const newInvoice = await dbGet('SELECT * FROM invoices WHERE id = ?', [result.lastID]);
    io.emit('invoice:added', newInvoice);
    res.status(201).json(newInvoice);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/invoices/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM invoices WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/invoices/:id', async (req, res) => {
  const { client, amount, status, date, description, site } = req.body;
  try {
    const existing = await dbGet('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Document introuvable' });

    await dbRun(
      `UPDATE invoices SET client = ?, amount = ?, status = ?, date = ?, description = ?, site = ? WHERE id = ?`,
      [
        client ?? existing.client,
        amount ?? existing.amount,
        status ?? existing.status,
        date ?? existing.date,
        description ?? existing.description,
        site ? normalizeInvoiceSite(site) : existing.site,
        req.params.id,
      ]
    );
    const updated = await dbGet('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
    io.emit('invoice:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/invoices/:id/convert', async (req, res) => {
  try {
    const existing = await dbGet('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Proforma introuvable' });
    if (existing.doc_type !== 'proforma') {
      return res.status(400).json({ error: 'Seule une proforma peut être convertie' });
    }

    const reference = buildInvoiceReference('facture', existing.site);
    await dbRun(
      `UPDATE invoices SET doc_type = 'facture', status = 'En attente', reference = ? WHERE id = ?`,
      [reference, req.params.id]
    );
    const updated = await dbGet('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
    io.emit('invoice:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DAILY EXPENSES ROUTES ---
async function siteExpenseTotals(site) {
  const today = new Date().toISOString().slice(0, 10);
  const expenses = (await dbGet('SELECT SUM(amount) AS total FROM daily_expenses WHERE site = ?', [site]))?.total || 0;
  const todayExpenses = (await dbGet('SELECT SUM(amount) AS total FROM daily_expenses WHERE site = ? AND date = ?', [site, today]))?.total || 0;
  return { expenses, todayExpenses };
}

app.get('/daily-expenses/summary', async (req, res) => {
  try {
    const salesTotal = (await dbGet('SELECT SUM(amount) AS total FROM sales'))?.total || 0;
    const invoicesTotal = (await dbGet("SELECT SUM(amount) AS total FROM invoices WHERE doc_type IS NULL OR doc_type = 'facture'"))?.total || 0;
    const limeteRepairGross =
      (await dbGet("SELECT SUM(cost) AS total FROM repairs WHERE garage_site = 'garage_limete' OR garage_site IS NULL"))?.total || 0;
    const gombeRepairGross =
      (await dbGet("SELECT SUM(cost) AS total FROM repairs WHERE garage_site = 'garage_gombe'"))?.total || 0;
    const limeteGross = limeteRepairGross || invoicesTotal * 0.5;
    const gombeGross = gombeRepairGross || invoicesTotal * 0.5;

    const showroomTotals = await siteExpenseTotals('showroom');
    const limeteTotals = await siteExpenseTotals('garage_limete');
    const gombeTotals = await siteExpenseTotals('garage_gombe');

    const garageExpenses = limeteTotals.expenses + gombeTotals.expenses;
    const garageToday = limeteTotals.todayExpenses + gombeTotals.todayExpenses;
    const garageGross = limeteGross + gombeGross;

    res.json({
      showroom: {
        gross: salesTotal,
        expenses: showroomTotals.expenses,
        todayExpenses: showroomTotals.todayExpenses,
        net: salesTotal - showroomTotals.expenses,
      },
      garage_limete: {
        gross: limeteGross,
        expenses: limeteTotals.expenses,
        todayExpenses: limeteTotals.todayExpenses,
        net: limeteGross - limeteTotals.expenses,
      },
      garage_gombe: {
        gross: gombeGross,
        expenses: gombeTotals.expenses,
        todayExpenses: gombeTotals.todayExpenses,
        net: gombeGross - gombeTotals.expenses,
      },
      garage: {
        gross: garageGross,
        expenses: garageExpenses,
        todayExpenses: garageToday,
        net: garageGross - garageExpenses,
      },
      general: {
        gross: salesTotal + garageGross,
        expenses: showroomTotals.expenses + garageExpenses,
        todayExpenses: showroomTotals.todayExpenses + garageToday,
        net: salesTotal + garageGross - showroomTotals.expenses - garageExpenses,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/daily-expenses', async (req, res) => {
  try {
    const mine = viewSite(req);
    const site = mine || normalizeExpenseSite(req.query.site);
    let expenses;
    if (site) {
      expenses = await dbAll('SELECT * FROM daily_expenses WHERE site = ? ORDER BY date DESC, id DESC', [site]);
    } else {
      expenses = await dbAll('SELECT * FROM daily_expenses ORDER BY date DESC, id DESC');
    }
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/daily-expenses', async (req, res) => {
  const { site, category, amount, description, date } = req.body;
  const mine = viewSite(req);
  const normalizedSite = mine || normalizeExpenseSite(site);
  if (!normalizedSite) {
    return res.status(400).json({ error: 'Site invalide' });
  }
  try {
    const prefix = invoiceSiteCode(normalizedSite);
    const reference = `DEP-${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const expenseDate = date || new Date().toISOString().slice(0, 10);
    const result = await dbRun(
      `INSERT INTO daily_expenses (reference, site, category, amount, description, date) VALUES (?, ?, ?, ?, ?, ?)`,
      [reference, normalizedSite, category || 'Autre', amount || 0, description || '', expenseDate]
    );
    const created = await dbGet('SELECT * FROM daily_expenses WHERE id = ?', [result.lastID]);
    io.emit('daily-expense:added', created);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/daily-expenses/:id', async (req, res) => {
  try {
    await dbRun('DELETE FROM daily_expenses WHERE id = ?', [req.params.id]);
    io.emit('daily-expense:deleted', { id: Number(req.params.id) });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TRANSACTIONS ROUTES ---
app.get('/transactions', async (req, res) => {
  try {
    const transactions = await dbAll("SELECT * FROM transactions ORDER BY id DESC");
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/transactions', async (req, res) => {
  const { reference, type, category, amount, description, date } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO transactions (reference, type, category, amount, description, date) VALUES (?, ?, ?, ?, ?, ?)`,
      [reference || `TRX-${Math.floor(1000 + Math.random() * 9000)}`, type || 'Entrée', category || 'Autre', amount || 0, description || '', date || new Date().toISOString().slice(0, 10)]
    );
    const newTransaction = await dbGet("SELECT * FROM transactions WHERE id = ?", [result.lastID]);
    io.emit('transaction:added', newTransaction);
    res.status(201).json(newTransaction);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/transactions/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM transactions WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CLIENTS ROUTES ---
app.get('/clients', async (req, res) => {
  try {
    const clients = await dbAll("SELECT * FROM clients ORDER BY id DESC");
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/clients', async (req, res) => {
  const { name, phone, email, status, lastActivity } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO clients (name, phone, email, status, lastActivity) VALUES (?, ?, ?, ?, ?)`,
      [name, phone || '', email || '', status || 'Actif', lastActivity || "Aujourd'hui"]
    );
    const newClient = await dbGet("SELECT * FROM clients WHERE id = ?", [result.lastID]);
    io.emit('client:added', newClient);
    res.status(201).json(newClient);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/clients/:id/dossier', async (req, res) => {
  try {
    const client = await dbGet('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    if (!client) return res.status(404).json({ error: 'Client introuvable' });
    const name = String(client.name || '').trim();
    const repairs = name
      ? await dbAll('SELECT id, reference, vehicle, status, technician, cost, client_phone, createdAt FROM repairs WHERE lower(client) = lower(?) ORDER BY id DESC LIMIT 30', [name])
      : [];
    const invoices = name
      ? await dbAll('SELECT id, reference, amount, status, date, doc_type, site FROM invoices WHERE lower(client) = lower(?) ORDER BY id DESC LIMIT 30', [name])
      : [];
    res.json({ client, repairs, invoices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/clients/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM clients WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCUMENTS ROUTES ---
app.get('/documents', async (req, res) => {
  try {
    const documents = await dbAll('SELECT * FROM documents ORDER BY id DESC');
    res.json(documents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/documents', async (req, res) => {
  const { title, type, vehicle, client, fileName, status, fileContent } = req.body;
  if (!title) return res.status(400).json({ error: 'Titre requis' });
  try {
    let filePath = null;
    let storedFileName = fileName || '';

    if (fileContent && fileName) {
      const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const absolutePath = path.join(uploadsDir, safeName);
      const buffer = Buffer.from(fileContent, 'base64');
      fs.writeFileSync(absolutePath, buffer);
      filePath = `/uploads/${safeName}`;
      storedFileName = fileName;
    }

    const result = await dbRun(
      `INSERT INTO documents (title, type, vehicle, client, fileName, filePath, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, type || 'Contrat', vehicle || '', client || '', storedFileName, filePath, status || 'Actif']
    );
    const doc = await dbGet('SELECT * FROM documents WHERE id = ?', [result.lastID]);
    io.emit('document:added', doc);
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/documents/:id', async (req, res) => {
  try {
    await dbRun('DELETE FROM documents WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const OFFICIAL_SITES = [
  ['showroom', 'Gombe', '835, Av. du Marché', '+243 999 929 722', 'showroom'],
  ['garage_limete', 'Limete', '740, 14e Rue', '+243 992 303 030', 'garage'],
  ['garage_gombe', 'Kimpwanza', '95, Av. de la Victoire', '+243 997 656 565', 'garage'],
  ['garage_lubumbashi', 'Lubumbashi', 'Av. Mzee Laurent-Désiré Kabila 20', '+243 999 982 717', 'garage'],
  ['garage_kolwezi', 'Kolwezi', 'Av. Mzee Laurent-Désiré Kabila 2259', '+243 998 169 999', 'garage'],
];

function siteSlug(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
}

async function relaxExpenseSites() {
  const row = await dbGet("SELECT sql FROM sqlite_master WHERE type='table' AND name='daily_expenses'");
  if (!row?.sql || !String(row.sql).includes('CHECK')) return;
  await dbRun(`CREATE TABLE daily_expenses_open (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT UNIQUE,
    site TEXT NOT NULL,
    category TEXT,
    amount REAL NOT NULL,
    description TEXT,
    date TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  await dbRun(`INSERT INTO daily_expenses_open (id, reference, site, category, amount, description, date, createdAt)
    SELECT id, reference, site, category, amount, description, date, createdAt FROM daily_expenses`);
  await dbRun('DROP TABLE daily_expenses');
  await dbRun('ALTER TABLE daily_expenses_open RENAME TO daily_expenses');
}

async function ensureSites() {
  await dbRun(`CREATE TABLE IF NOT EXISTS sites (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    address TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    kind TEXT DEFAULT 'garage'
  )`);
  for (const row of OFFICIAL_SITES) {
    await dbRun('INSERT OR IGNORE INTO sites (id, label, address, phone, kind) VALUES (?, ?, ?, ?, ?)', row);
  }
  await dbRun('ALTER TABLE sites ADD COLUMN position INTEGER DEFAULT 0').catch(() => null);
  const officialOrder = { showroom: 1, garage_limete: 2, garage_gombe: 3, garage_lubumbashi: 4, garage_kolwezi: 5 };
  for (const [id, position] of Object.entries(officialOrder)) {
    await dbRun('UPDATE sites SET position = ? WHERE id = ? AND (position IS NULL OR position = 0)', [position, id]);
  }
  const pending = await dbAll("SELECT id FROM sites WHERE id LIKE 'site_%' AND (position IS NULL OR position = 0) ORDER BY label");
  let nextPosition = 6;
  for (const row of pending) {
    await dbRun('UPDATE sites SET position = ? WHERE id = ?', [nextPosition, row.id]);
    nextPosition += 1;
  }
  const rows = await dbAll('SELECT id FROM sites');
  for (const row of rows) registerSite(row.id);
  await relaxExpenseSites();
}

app.get('/sites', async (req, res) => {
  try {
    const rows = await dbAll('SELECT id, label, address, phone, kind FROM sites ORDER BY position, label');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/sites', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const label = String(req.body?.label || req.body?.name || '').trim();
  const address = String(req.body?.address || '').trim();
  const phone = String(req.body?.phone || '').trim();
  if (label.length < 2) return res.status(400).json({ error: 'Nom du site requis' });
  const slug = siteSlug(label);
  if (!slug) return res.status(400).json({ error: 'Nom du site invalide' });
  try {
    const duplicate = await dbGet('SELECT id FROM sites WHERE lower(label) = lower(?)', [label]);
    if (duplicate) return res.status(400).json({ error: 'Ce site existe déjà' });
    let id = `site_${slug}`;
    let n = 2;
    while (await dbGet('SELECT id FROM sites WHERE id = ?', [id])) id = `site_${slug}_${n++}`;
    const maxPosition = await dbGet('SELECT COALESCE(MAX(position), 0) AS n FROM sites');
    await dbRun('INSERT INTO sites (id, label, address, phone, kind, position) VALUES (?, ?, ?, ?, ?, ?)', [id, label, address, phone, 'garage', Number(maxPosition?.n || 0) + 1]);
    registerSite(id);
    await dbRun(`CREATE TABLE IF NOT EXISTS part_stocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL,
      site TEXT NOT NULL,
      quantity REAL DEFAULT 0,
      UNIQUE(part_id, site)
    )`);
    const parts = await dbAll('SELECT id FROM parts');
    for (const part of parts) {
      await dbRun('INSERT OR IGNORE INTO part_stocks (part_id, site, quantity) VALUES (?, ?, 0)', [part.id, id]);
    }
    const row = await dbGet('SELECT id, label, address, phone, kind FROM sites WHERE id = ?', [id]);
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

ensureSites()
  .catch((err) => console.error('Sites:', err.message))
  .finally(() => {
    registerGarageOps(app, { dbRun, dbGet, dbAll, io });
    registerStock(app, { dbRun, dbGet, dbAll, io });
    server.listen(PORT, HOST, () => {
      console.log(`Express API & WebSockets listening on http://${HOST}:${PORT}`);
    });
  });
