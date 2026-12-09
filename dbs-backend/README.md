# Webebank banking API

The FastAPI application is organized under `src/`: shared models, core
configuration/security/database code, and feature modules for auth, accounts,
transactions, and admin.

## Local setup

```bash
uv sync
if [ ! -f .env ]; then cp .env.example .env; fi
uv run uvicorn src.main:app --reload
```

`.env` is ignored by git. The example config is for a local SQLite demo and
explicitly enables a local-only staff account (`10000001` /
`LocalOnly-Admin-456`). Production never creates that account. The simulated
OTP is `482910` locally; production registration and transfers stay disabled
unless an SMS verification provider is configured.

For a public coursework demo without an SMS provider, keep `APP_ENV=production`
and explicitly set `DEMO_MODE=true` on the backend plus `VITE_DEMO_MODE=true`
for the frontend build. Anyone can then register using the displayed shared
demo OTP and make simulated internal transfers; no SMS is sent and no external
funds move. The UI warns visitors to use fictional identity details. Never use
this mode for real customers or real money. Keep `DEMO_MODE` false to block
public registration and transfers.

The default CORS allowlist includes the local Vite app and the current
`https://webebank.netlify.app` frontend. When moving the frontend to Vercel,
add its exact production origin to the Render service's comma-separated
`CORS_ORIGINS` value, keeping the old origin until cutover is verified.

For a first production admin, set `ADMIN_BOOTSTRAP_ENABLED=true` and provide
`ADMIN_BOOTSTRAP_PASSWORD` in the hosting provider's environment settings.
The default staff ID is `10000001`; optionally set `ADMIN_BOOTSTRAP_STAFF_ID`,
`ADMIN_BOOTSTRAP_FULL_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and
`ADMIN_BOOTSTRAP_ROLE` (`owner` or `admin`).
The password must be at least 12 characters. On startup, the app creates a
separate staff administrator only if one does not already exist. After the
first successful bootstrap, disable the flag and remove the bootstrap
variables. `/admin` requires a staff login; customer accounts cannot access
the admin APIs.

Run the isolated SQLite API tests with:

```bash
uv run python -m unittest discover -s tests -v
```

## API

Service status: `/` and `/health`. Interactive docs: `/docs`.
Account balances and transaction amounts are denominated in Bangladeshi Taka
(BDT/৳).

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/accounts/me`, `GET/POST /api/accounts`
- `POST /api/transactions/transfer`, `POST /api/transactions/request`
- `GET /api/transactions/history`
- `GET/POST/PATCH/DELETE /api/beneficiaries`
- `GET /api/admin/users`
- `GET /api/admin/transactions/pending`
- `PATCH /api/admin/transactions/{id}/approve`
- `PATCH /api/admin/accounts/{id}/status`
- `POST /api/admin/auth/login` (Staff ID and password; issues a staff-only token)

Registration validates a Bangladesh mobile number, a 10- or 17-digit NID, date
of birth, simulated OTP, and six-digit PIN. It generates an eight-digit
Customer ID and creates the selected savings/current account with a 1,000.00
BDT welcome balance in one database transaction. The new user's KYC status is
`pending`. Login accepts Customer ID or mobile number plus PIN. Transfers lock
source and receiver accounts, require the simulated transaction OTP, validate
account status and funds, and update balances atomically. Deposit/withdraw
requests remain pending until an administrator approves or rejects them.
