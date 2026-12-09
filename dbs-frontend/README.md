# Webebank Digital Banking

Responsive React + TypeScript banking UI backed by the FastAPI service in
`../dbs-backend`.

## Run locally

```bash
npm install
npm run dev
```

Locally, the UI connects to `http://localhost:8000/api`. Production builds
default to the deployed Render API at
`https://digital-banking-system-82zr.onrender.com/api`. Set `VITE_API_URL` in
`.env.local` or the hosting provider's environment settings to override either.
Vite embeds this value at build time, so redeploy after changing it in Netlify.

Run `npm run build` for a production build and `npm run lint` for ESLint.

## Application structure

- `src/app/` – routing and page composition
- `src/core/` – shared HTTP client, API types, and authentication state
- `src/features/` – feature-specific API modules for auth, accounts,
  transactions, and administration

The app includes step-based e-KYC onboarding with a simulated OTP, Customer
ID/mobile-number plus PIN login, account overview, OTP-confirmed transfers,
deposit and withdrawal requests, transaction statements and filters, beneficiary
management, loan/DPS calculators, and role-protected admin tools.
