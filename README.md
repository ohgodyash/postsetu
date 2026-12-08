# PostSetu

**PostSetu** is an original, India-first social media publishing and scheduling web application.

It does three things well:
1. **Connect** Instagram Professional accounts and Facebook Pages.
2. **Create once & publish** across your connected accounts.
3. **Schedule** posts in **Indian Standard Time (IST)** for automatic future publishing.

---

## Tech Stack
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Cron)
- **Social APIs**: Official Meta Graph API & Instagram Graph API
- **Version Control**: Git & GitHub

## Project Documentation
- [PRODUCT.md](./PRODUCT.md) — What PostSetu does (and what it intentionally does not do)
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture and data model
- [AUDIT.md](./AUDIT.md) — Principal Engineer baseline assessment & P0–P2 plan
- [ROADMAP.md](./ROADMAP.md) — Step-by-step implementation phases
- [PROGRESS.md](./PROGRESS.md) — Current build status
- [SECURITY.md](./SECURITY.md) — Security controls and token protection
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Vercel, Supabase, and Meta deployment guide
- [TESTING.md](./TESTING.md) — How every feature is tested before completion
- [CHANGELOG.md](./CHANGELOG.md) — History of implemented changes
- [AGENTS.md](./AGENTS.md) — Engineering and collaboration rules
- [.env.example](./.env.example) — Required environment variable names

## Prerequisites
- **Node.js** (v20+ recommended; v26.13.0 installed) and **npm**
- **Git** (installed)
- Free **GitHub** account
- Free **Supabase** account & project
- Free **Meta for Developers** account (with a Facebook Page + linked Instagram Professional account)

## Local Setup (Available after Phase 1)
```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and fill in your keys
cp .env.example .env.local

# 3. Run the development server
npm run dev
```

Open `http://localhost:3000` in your browser.
