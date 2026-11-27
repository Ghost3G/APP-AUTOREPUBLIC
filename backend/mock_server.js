/** @deprecated Utiliser `npm run dev` (server.js). Ce fichier ne doit plus être lancé. */
console.error('mock_server.js est obsolète. Lancez : cd backend && npm run dev');
process.exit(1);

const http = require('http');

const vehicles = [
  { id: 1, brand: 'Toyota', model: 'Land Cruiser 300', year: 2023, mileage: 15000, vin: 'JTMCR9JAXN00012345', status: 'disponible', purchasePrice: 75000, salePrice: 95000, coverImage: '/images/cars/land_cruiser.png' },
  { id: 2, brand: 'Nissan', model: 'Patrol', year: 2022, mileage: 20000, vin: 'JN8AY2NE0X9304567', status: 'disponible', purchasePrice: 45000, salePrice: 64000, coverImage: '/images/cars/nissan_patrol.png' },
  { id: 3, brand: 'Range Rover', model: 'Sport', year: 2021, mileage: 18000, vin: 'SALWR2RVXMA123456', status: 'reserve', purchasePrice: 55000, salePrice: 78000, coverImage: '/images/cars/range_rover.png' },
  { id: 4, brand: 'Mercedes', model: 'G63 AMG', year: 2023, mileage: 8000, vin: 'W1N4632761X123789', status: 'disponible', purchasePrice: 160000, salePrice: 230000, coverImage: '/images/cars/range_rover.png' },
  { id: 5, brand: 'Lexus', model: 'LX 600', year: 2022, mileage: 12000, vin: 'JTJAB7CX2N4023456', status: 'vendu', purchasePrice: 95000, salePrice: 125000, coverImage: '/images/cars/land_cruiser.png' },
  { id: 6, brand: 'Toyota', model: 'Land Cruiser Prado', year: 2022, mileage: 22000, vin: 'JTEBU9FJ2MK123456', status: 'disponible', purchasePrice: 48000, salePrice: 67000, coverImage: '/images/cars/land_cruiser.png' },
  { id: 7, brand: 'BMW', model: 'X5 xDrive40i', year: 2023, mileage: 10000, vin: '5UXCR6C0XM9F12345', status: 'reserve', purchasePrice: 58000, salePrice: 82000, coverImage: '/images/cars/range_rover.png' },
  { id: 8, brand: 'Hyundai', model: 'Palisade', year: 2022, mileage: 19000, vin: 'KMR5DHE9NU123456', status: 'disponible', purchasePrice: 40000, salePrice: 56000, coverImage: '/images/cars/nissan_patrol.png' },
  { id: 9, brand: 'Ford', model: 'F-150 Lariat', year: 2023, mileage: 9000, vin: '1FTFW1E89NFA12345', status: 'disponible', purchasePrice: 50000, salePrice: 70000, coverImage: '/images/cars/nissan_patrol.png' },
  { id: 10, brand: 'Chevrolet', model: 'Tahoe', year: 2023, mileage: 7000, vin: '1GNSKCKD2PR123456', status: 'disponible', purchasePrice: 52000, salePrice: 73000, coverImage: '/images/cars/nissan_patrol.png' },
];

const server = http.createServer((req, res) => {
  const { method, url } = req;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (method === 'GET' && (url === '/vehicles' || url === '/vehicles/')) {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(vehicles));
    return;
  }

  if (method === 'GET' && url === '/dashboard') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ stats: { totalVehicles: vehicles.length } }));
    return;
  }

  if (method === 'DELETE') {
    const parts = url.split('/');
    const id = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(id)) {
      const idx = vehicles.findIndex(v => v.id === id);
      if (idx !== -1) {
        vehicles.splice(idx, 1);
      }
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true }));
    return;
  }

  if (method === 'POST') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true }));
    return;
  }

  // generic 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

const PORT = process.env.PORT || 3333;
server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Mock API server running on http://localhost:${PORT}`);
});
