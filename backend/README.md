# Backend AUTO REPUBLIC — Express + SQLite

**Stack de production documentée.** Le dossier `app/` (AdonisJS / MySQL) est conservé à titre historique mais **n'est pas utilisé** au runtime.

## Démarrage

```bash
cd backend
npm install --legacy-peer-deps
npm run dev
```

Serveur : `http://localhost:3333`  
Base SQLite : `tmp/auto_republic.sqlite3`

## Authentification

- JWT (`jsonwebtoken`) + mots de passe hashés (`bcryptjs`)
- Middleware global sur toutes les routes sauf : `/auth/login`, `/auth/logout`, `/setup`, `/health`
- Socket.IO : token JWT dans `handshake.auth.token`

Compte seed :

- Email : `admin@autorepublic.com`
- Mot de passe : `password123`

Variables d'environnement :

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret de signature JWT (obligatoire en production) |
| `JWT_EXPIRES_IN` | Durée du token (défaut : `7d`) |
| `PORT` | Port HTTP (défaut : `3333`) |

## Frontend

Le frontend Next.js proxifie les appels API via `/api/backend/*` et envoie le cookie `auth_token` (httpOnly) en header `Authorization`.

## Uploads

Fichiers stockés dans `uploads/`, servis sur `/uploads/*`.

## Tests

```bash
npm test
```

## Rôles

`SUPER_ADMIN`, `ADMIN`, `RESPONSABLE_GARAGE`, `RESPONSABLE_SHOWROOM`, `RECEPTIONNISTE`, `TECHNICIEN`, `COMPTABLE`
