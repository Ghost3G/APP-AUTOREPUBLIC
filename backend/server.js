const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3333;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

app.use(cors());
app.use(express.json());

// Ensure tmp directory exists
const tmpDir = path.join(__dirname, 'tmp');
if (!fs.existsSync(tmpDir)) {
  fs.mkdirSync(tmpDir);
}

const db = new sqlite3.Database(path.join(tmpDir, 'auto_republic.sqlite3'));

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
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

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
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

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
    site TEXT NOT NULL CHECK(site IN ('showroom', 'garage')),
    category TEXT,
    amount REAL NOT NULL,
    description TEXT,
    date TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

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
    status TEXT DEFAULT 'Actif',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Seed user if not exists
  db.get("SELECT COUNT(*) AS count FROM users", (err, row) => {
    if (row && row.count === 0) {
      db.run(`INSERT INTO users (name, email, password, role, site_affectation) VALUES 
        ('Admin', 'admin@autorepublic.com', 'password123', 'ADMIN', 'Tous'),
        ('Agent 1', 'agent1@example.com', 'password123', 'AGENT', 'Showroom'),
        ('Agent 2', 'agent2@example.com', 'password123', 'AGENT', 'Garage')
      `);
    }
  });

  // Aligner l'email admin avec l'interface de connexion
  db.run(
    `UPDATE users SET email = 'admin@autorepublic.com' WHERE email = 'admin@example.com'`
  );
  db.run(
    `INSERT OR IGNORE INTO users (name, email, password, role, site_affectation) VALUES
      ('Admin', 'admin@autorepublic.com', 'password123', 'ADMIN', 'Tous')`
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
      const stmt = db.prepare(`INSERT INTO repairs (reference, vehicle, client, technician, status, cost) VALUES (?, ?, ?, ?, ?, ?)`);
      stmt.run('OT-2024-0158', 'Nissan Patrol', 'John Doe', 'Pierre M.', 'Diagnostic', 0);
      stmt.run('OT-2024-0157', 'Toyota Prado', 'Alain Kabeya', 'David K.', 'En cours', 450);
      stmt.run('OT-2024-0156', 'Range Rover Sport', 'Patrick Lubaki', 'Dave R.', 'En cours', 320);
      stmt.run('OT-2024-0155', 'Mercedes GLE 350', 'Grace M.', 'Pierre M.', 'Attente pièces', 0);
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

// Real-time tracking
const connectedAgents = new Set();

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('agent:login', (userData) => {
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

// --- AUTH ROUTES ---
const LOGIN_EMAIL_ALIASES = {
  'admin@example.com': 'admin@autorepublic.com',
};

function sanitizeUser(user) {
  if (!user) return user;
  const { password, ...safeUser } = user;
  return safeUser;
}

app.post('/auth/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  try {
    const resolvedEmail = LOGIN_EMAIL_ALIASES[email] || email;
    const user = await dbGet('SELECT * FROM users WHERE LOWER(email) = ?', [resolvedEmail]);
    if (!user) return res.status(401).json({ error: 'Utilisateur introuvable' });

    if (user.password !== password) {
      return res.status(401).json({ error: 'Mot de passe incorrect' });
    }

    res.json({ token: 'mock-jwt-token', user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/auth/me', async (req, res) => {
  try {
    const user = await dbGet('SELECT * FROM users LIMIT 1');
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/auth/logout', (req, res) => {
  res.json({ success: true });
});

app.get('/users', async (req, res) => {
  try {
    const users = await dbAll("SELECT id, name, email, role, site_affectation FROM users");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/users', async (req, res) => {
  // In a real app, verify admin role via JWT first.
  const { name, email, role, site_affectation, password } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO users (name, email, password, role, site_affectation) VALUES (?, ?, ?, ?, ?)`,
      [name, email, password || 'password123', role || 'AGENT', site_affectation || 'Tous']
    );
    const newUser = await dbGet("SELECT id, name, email, role, site_affectation FROM users WHERE id = ?", [result.lastID]);
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/users/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/users/:id', async (req, res) => {
  const { name, email, role, site, site_affectation, password, status } = req.body;
  try {
    const existing = await dbGet('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Utilisateur introuvable' });

    const siteValue = site_affectation || site || existing.site_affectation;
    const roleValue = role || existing.role;

    if (password) {
      await dbRun(
        'UPDATE users SET name = ?, email = ?, role = ?, site_affectation = ?, password = ? WHERE id = ?',
        [name || existing.name, email || existing.email, roleValue, siteValue, password, req.params.id]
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

    await dbRun(
      `INSERT INTO users (name, email, password, role, site_affectation) VALUES (?, ?, ?, ?, ?)`,
      ['Administrateur', 'admin@autorepublic.com', 'password123', 'SUPER_ADMIN', 'Tous']
    );

    res.status(201).json({
      success: true,
      message: 'Base de données initialisée avec succès',
      data: { adminUser: { email: 'admin@autorepublic.com', role: 'SUPER_ADMIN' } },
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
    const { totalVehiclesShowroom } = await dbGet("SELECT COUNT(*) AS totalVehiclesShowroom FROM vehicles WHERE status = 'disponible'");
    const { totalVehiclesGarage } = await dbGet("SELECT COUNT(*) AS totalVehiclesGarage FROM repairs WHERE status != 'Terminé'");
    const { totalRepairs } = await dbGet("SELECT COUNT(*) AS totalRepairs FROM repairs WHERE status = 'En cours'");
    const { unpaidInvoicesCount, unpaidInvoicesAmount } = await dbGet("SELECT COUNT(*) AS unpaidInvoicesCount, SUM(amount) AS unpaidInvoicesAmount FROM invoices WHERE status IN ('Impayée', 'Relance')");
    const { monthlyRevenue } = await dbGet("SELECT SUM(amount) AS monthlyRevenue FROM transactions WHERE type = 'Entrée'");
    const { readyVehicles } = await dbGet("SELECT COUNT(*) AS readyVehicles FROM vehicles WHERE status = 'reserve'");

    const recentVehicles = await dbAll("SELECT * FROM vehicles ORDER BY id DESC LIMIT 5");
    const recentRepairs = await dbAll("SELECT * FROM repairs ORDER BY id DESC LIMIT 5");
    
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
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const DEMO_REVENUE_CHART = {
  data: [
    { month: 'Juin', showroom: 18500, garage: 8200, total: 26700 },
    { month: 'Juil', showroom: 22100, garage: 9800, total: 31900 },
    { month: 'Août', showroom: 19800, garage: 9100, total: 28900 },
    { month: 'Sept', showroom: 24200, garage: 11200, total: 35400 },
    { month: 'Oct', showroom: 26400, garage: 12100, total: 38500 },
    { month: 'Nov', showroom: 28100, garage: 13000, total: 41100 },
    { month: 'Déc', showroom: 25200, garage: 11500, total: 36700 },
    { month: 'Jan', showroom: 30200, garage: 14200, total: 44400 },
    { month: 'Fév', showroom: 27500, garage: 12800, total: 40300 },
    { month: 'Mars', showroom: 31800, garage: 15100, total: 46900 },
    { month: 'Avr', showroom: 29100, garage: 13600, total: 42700 },
    { month: 'Mai', showroom: 28500, garage: 14000, total: 42500 },
  ],
  totals: { showroom: 28500, garage: 14000, general: 42500 },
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

    const salesRows = await dbAll(
      `SELECT strftime('%Y-%m', COALESCE(NULLIF(date, ''), createdAt)) AS month, SUM(amount) AS total
       FROM sales GROUP BY month`
    );
    const invoiceRows = await dbAll(
      `SELECT strftime('%Y-%m', COALESCE(NULLIF(date, ''), createdAt)) AS month, SUM(amount) AS total
       FROM invoices GROUP BY month`
    );

    const salesMap = Object.fromEntries(salesRows.filter((r) => r.month).map((r) => [r.month, r.total || 0]));
    const invoiceMap = Object.fromEntries(invoiceRows.filter((r) => r.month).map((r) => [r.month, r.total || 0]));

    const expenseRows = await dbAll(
      `SELECT site, strftime('%Y-%m', COALESCE(NULLIF(date, ''), createdAt)) AS month, SUM(amount) AS total
       FROM daily_expenses GROUP BY site, month`
    );
    const showroomExpenseMap = {};
    const garageExpenseMap = {};
    expenseRows.forEach((r) => {
      if (!r.month) return;
      if (r.site === 'showroom') showroomExpenseMap[r.month] = r.total || 0;
      if (r.site === 'garage') garageExpenseMap[r.month] = r.total || 0;
    });

    const data = monthSlots.map(({ key, label }) => {
      const showroomGross = Math.round(salesMap[key] || 0);
      const garageGross = Math.round(invoiceMap[key] || 0);
      const showroomExpenses = Math.round(showroomExpenseMap[key] || 0);
      const garageExpenses = Math.round(garageExpenseMap[key] || 0);
      const showroom = Math.max(0, showroomGross - showroomExpenses);
      const garage = Math.max(0, garageGross - garageExpenses);
      return { month: label, showroom, garage, total: showroom + garage };
    });

    const totalShowroom = data.reduce((s, d) => s + d.showroom, 0);
    const totalGarage = data.reduce((s, d) => s + d.garage, 0);

    if (totalShowroom + totalGarage === 0) {
      return res.json({ ...DEMO_REVENUE_CHART, source: 'demo' });
    }

    res.json({
      data,
      totals: {
        showroom: totalShowroom,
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
    const vehicles = await dbAll("SELECT * FROM vehicles ORDER BY id DESC");
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/vehicles', async (req, res) => {
  const { brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO vehicles (brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [brand, model, year || new Date().getFullYear(), mileage || 0, vin, status || 'disponible', purchasePrice || 0, salePrice || 0, coverImage || '/images/cars/placeholder.png']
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
  const { brand, model, year, mileage, vin, status, purchasePrice, salePrice, coverImage } = req.body;
  try {
    const existing = await dbGet("SELECT * FROM vehicles WHERE id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    await dbRun(
      `UPDATE vehicles SET brand = ?, model = ?, year = ?, mileage = ?, vin = ?, status = ?, purchasePrice = ?, salePrice = ?, coverImage = ? WHERE id = ?`,
      [
        brand ?? existing.brand,
        model ?? existing.model,
        year ?? existing.year,
        mileage ?? existing.mileage,
        vin ?? existing.vin,
        status ?? existing.status,
        purchasePrice ?? existing.purchasePrice,
        salePrice ?? existing.salePrice,
        coverImage ?? existing.coverImage,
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
    const repairs = await dbAll("SELECT * FROM repairs ORDER BY id DESC");
    res.json(repairs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/repairs', async (req, res) => {
  const { reference, vehicle, client, technician, status, cost } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO repairs (reference, vehicle, client, technician, status, cost) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        reference || `OT-${Math.floor(1000 + Math.random() * 9000)}`,
        vehicle, 
        client, 
        technician, 
        status || 'Diagnostic', 
        cost || 0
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

// --- PARTS ROUTES ---
app.get('/parts', async (req, res) => {
  try {
    const parts = await dbAll("SELECT * FROM parts ORDER BY id DESC");
    res.json(parts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/parts', async (req, res) => {
  const { reference, name, category, stock, price } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO parts (reference, name, category, stock, price) VALUES (?, ?, ?, ?, ?)`,
      [reference || `P-${Math.floor(1000 + Math.random() * 9000)}`, name, category, stock || 0, price || 0]
    );
    const newPart = await dbGet("SELECT * FROM parts WHERE id = ?", [result.lastID]);
    io.emit('part:added', newPart);
    res.status(201).json(newPart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/parts/:id', async (req, res) => {
  try {
    await dbRun("DELETE FROM parts WHERE id = ?", [req.params.id]);
    res.json({ success: true });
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
app.get('/technicians', async (req, res) => {
  try {
    const technicians = await dbAll("SELECT * FROM technicians ORDER BY name ASC");
    res.json(technicians);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/technicians', async (req, res) => {
  const { name, skills, workload, status } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO technicians (name, skills, workload, status) VALUES (?, ?, ?, ?)`,
      [name, skills, workload || 0, status || 'Disponible']
    );
    const newTechnician = await dbGet("SELECT * FROM technicians WHERE id = ?", [result.lastID]);
    io.emit('technician:added', newTechnician);
    res.status(201).json(newTechnician);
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
  const { vehicle, client, amount, date, status } = req.body;
  try {
    const reference = `VNT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await dbRun(
      `INSERT INTO sales (reference, vehicle, client, amount, date, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [reference, vehicle, client, amount, date, status || 'Conclue']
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
    const invoices = await dbAll("SELECT SUM(amount) as total FROM invoices");
    const transactionsIn = await dbAll("SELECT SUM(amount) as total FROM transactions WHERE type = 'Entrée'");
    const transactionsOut = await dbAll("SELECT SUM(amount) as total FROM transactions WHERE type = 'Sortie'");
    const showroomExpenses = await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'showroom'");
    const garageExpenses = await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'garage'");

    const showroomGross = sales[0].total || 0;
    const garageGross = invoices[0].total || 0;
    const showroomExpenseTotal = showroomExpenses?.total || 0;
    const garageExpenseTotal = garageExpenses?.total || 0;

    res.json({
      showroomRevenue: showroomGross - showroomExpenseTotal,
      garageRevenue: garageGross - garageExpenseTotal,
      showroomGross,
      garageGross,
      showroomExpenses: showroomExpenseTotal,
      garageExpenses: garageExpenseTotal,
      netProfit: (transactionsIn[0].total || 0) - (transactionsOut[0].total || 0),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// --- INVOICES ROUTES ---
app.get('/invoices', async (req, res) => {
  try {
    const invoices = await dbAll("SELECT * FROM invoices ORDER BY id DESC");
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/invoices', async (req, res) => {
  const { reference, client, amount, status, date } = req.body;
  try {
    const result = await dbRun(
      `INSERT INTO invoices (reference, client, amount, status, date) VALUES (?, ?, ?, ?, ?)`,
      [reference || `INV-${Math.floor(1000 + Math.random() * 9000)}`, client, amount || 0, status || 'En attente', date || new Date().toISOString().slice(0, 10)]
    );
    const newInvoice = await dbGet("SELECT * FROM invoices WHERE id = ?", [result.lastID]);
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

// --- DAILY EXPENSES ROUTES ---
app.get('/daily-expenses/summary', async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const salesTotal = (await dbGet('SELECT SUM(amount) AS total FROM sales'))?.total || 0;
    const invoicesTotal = (await dbGet('SELECT SUM(amount) AS total FROM invoices'))?.total || 0;
    const showroomExpenses = (await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'showroom'"))?.total || 0;
    const garageExpenses = (await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'garage'"))?.total || 0;
    const showroomToday = (await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'showroom' AND date = ?", [today]))?.total || 0;
    const garageToday = (await dbGet("SELECT SUM(amount) AS total FROM daily_expenses WHERE site = 'garage' AND date = ?", [today]))?.total || 0;

    res.json({
      showroom: {
        gross: salesTotal,
        expenses: showroomExpenses,
        todayExpenses: showroomToday,
        net: salesTotal - showroomExpenses,
      },
      garage: {
        gross: invoicesTotal,
        expenses: garageExpenses,
        todayExpenses: garageToday,
        net: invoicesTotal - garageExpenses,
      },
      general: {
        gross: salesTotal + invoicesTotal,
        expenses: showroomExpenses + garageExpenses,
        todayExpenses: showroomToday + garageToday,
        net: salesTotal + invoicesTotal - showroomExpenses - garageExpenses,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/daily-expenses', async (req, res) => {
  try {
    const site = req.query.site;
    let expenses;
    if (site === 'showroom' || site === 'garage') {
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
  if (site !== 'showroom' && site !== 'garage') {
    return res.status(400).json({ error: 'Site invalide (showroom ou garage)' });
  }
  try {
    const reference = `DEP-${site === 'showroom' ? 'SH' : 'GR'}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const expenseDate = date || new Date().toISOString().slice(0, 10);
    const result = await dbRun(
      `INSERT INTO daily_expenses (reference, site, category, amount, description, date) VALUES (?, ?, ?, ?, ?, ?)`,
      [reference, site, category || 'Autre', amount || 0, description || '', expenseDate]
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
  const { title, type, vehicle, client, fileName, status } = req.body;
  if (!title) return res.status(400).json({ error: 'Titre requis' });
  try {
    const result = await dbRun(
      `INSERT INTO documents (title, type, vehicle, client, fileName, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [title, type || 'Contrat', vehicle || '', client || '', fileName || '', status || 'Actif']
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

server.listen(PORT, () => {
  console.log(`Express API & WebSockets listening on http://localhost:${PORT}`);
});
