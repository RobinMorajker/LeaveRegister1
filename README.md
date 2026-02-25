# LeaveRegister

A Next.js + Prisma + SQLite medical leave management system for tracking doctor leave assignments and requests.

## Setup & Run

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your values (defaults work for local dev):

```
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Initialize the database

```bash
npm run db:push   # create schema
npm run db:seed   # seed with sample data
```

### 4. Start the dev server

```bash
npm run dev
```

App runs at **http://localhost:3000**

---

### Default login credentials (created by seed)

- **Email:** admin@hospital.local
- **Password:** changeme123

---

## Other useful commands

| Command | Description |
|---|---|
| `npm run build && npm start` | Production build |
| `npm run db:reset` | Reset & re-seed database |
| `npm run lint` | Run linter |
