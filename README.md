# Digital Banking System

A full-stack coursework demo for digital banking workflows, built with FastAPI
and React. It includes customer onboarding, account management, simulated
transfers, deposit and withdrawal requests, transaction history, and a
staff-only administration dashboard.

> **Course project demo only.** This is not a real bank and does not move real
> money or perform real identity verification. Use fictional information only.
> The public demo uses a shared simulated OTP shown in the app; never use real
> customer data, passwords, phone numbers, or identity documents.

## Live demo

- **Web app:** <https://webebank.netlify.app> (current; Vercel migration in progress)
- **API health:** <https://digital-banking-system-82rz.onrender.com/health>
- **API documentation:** <https://digital-banking-system-82rz.onrender.com/docs>

The free backend may sleep while idle, so the first request can take a little
while to respond.

## Features

- Customer registration, simulated mobile verification, and PIN login
- Savings and current accounts with a simulated welcome balance
- Account balances, transfers, and calculators denominated in Bangladeshi Taka (BDT/৳)
- Account-to-account transfers and saved beneficiaries
- Deposit and withdrawal requests with admin approval
- Searchable transaction history and printable statements
- Loan EMI and savings/DPS calculators
- Staff-only dashboard for reviewing members, account status, and requests
- Responsive React interface with client-side form validation

## Tech stack

- **Backend:** Python 3.14+, FastAPI, SQLAlchemy, PostgreSQL
- **Frontend:** React, TypeScript, Vite, React Router, TanStack Query, Zustand
- **Hosting:** Render (API); web app currently on Netlify and being migrated to Vercel

## Run locally

Prerequisites: Python 3.14 or newer, [uv](https://docs.astral.sh/uv/), and
Node.js with npm.

1. Start the backend:

   ```bash
   cd dbs-backend
   uv sync
   if [ ! -f .env ]; then cp .env.example .env; fi
   uv run uvicorn src.main:app --reload
   ```

   The example configuration uses a local SQLite database. Keep `.env` private
   and replace any local demo secrets before using a non-demo environment.

2. In another terminal, start the frontend:

   ```bash
   cd dbs-frontend
   npm install
   npm run dev
   ```

   Open <http://localhost:5173>. During local development, the frontend uses
   `http://localhost:8000/api` by default.

## Public demo configuration

The deployed coursework demo enables a dedicated backend `DEMO_MODE=true`
flag while keeping `APP_ENV=production`; the frontend build uses
`VITE_DEMO_MODE=true` to show the matching demo notice and OTP instructions.
No SMS is sent. Set both flags to `false` and redeploy to disable public demo
registration and show the non-demo UI. Do not enable this mode for real
banking, real customers, or real funds.

## Move the frontend to Vercel

The Vercel SPA rewrite is configured in `dbs-frontend/vercel.json`. To create
the production deployment:

1. Import `sazid99/Digital-Banking-System` into Vercel and set **Root
   Directory** to `dbs-frontend`. Vercel should detect Vite; the build command
   is `npm run build` and the output directory is `dist`.
2. Set `VITE_API_URL` to
   `https://digital-banking-system-82rz.onrender.com/api` and
   `VITE_DEMO_MODE` to `true` in the Vercel production environment.
3. After the first deployment, add its exact production origin (for example,
   `https://<your-project>.vercel.app`) to the Render API's comma-separated
   `CORS_ORIGINS` value. Keep the existing origin during the transition, then
   remove `https://webebank.netlify.app` after the Vercel site is verified.
4. Verify login, registration, and dashboard data on the Vercel URL before
   changing the public link above or disabling the Netlify site.

Vite embeds `VITE_*` values during the build, so redeploy after changing them.
Keep hosting credentials and `.env` files out of Git.

## Project layout

```text
dbs-backend/   FastAPI service, database models, and API feature modules
dbs-frontend/  React app, shared client state, and feature modules
```

See [backend setup and API notes](./dbs-backend/README.md) and
[frontend setup](./dbs-frontend/README.md) for more details.
