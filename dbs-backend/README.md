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
explicitly enables the demo admin seed. The demo admin signs in with Customer
ID `10000001` and PIN `123456`; the simulated OTP is `482910`. Seeding is
forcibly skipped when `APP_ENV=production`. The simulated OTP is disabled in
production because an SMS verification provider is not configured. Configure
real OTP delivery and set `SEED_ADMIN=false` before production deployment.

For a first production admin, set `ADMIN_BOOTSTRAP_ENABLED=true` and provide
`ADMIN_BOOTSTRAP_FULL_NAME`, `ADMIN_BOOTSTRAP_NID_NUMBER`,
`ADMIN_BOOTSTRAP_PHONE_NUMBER`, `ADMIN_BOOTSTRAP_DATE_OF_BIRTH` (`YYYY-MM-DD`),
and a private six-digit `ADMIN_BOOTSTRAP_PIN` in the hosting provider's
environment settings. On startup, the app creates verified admin Customer ID
`10000001` only if no admin exists. After the first successful bootstrap,
disable the flag and remove the bootstrap variables. `/admin` still requires an
admin login; regular users are shown an access-denied screen instead of the
user dashboard.

Run the isolated SQLite API tests with:

```bash
uv run python -m unittest discover -s tests -v
```

## API

Interactive docs: `/docs`.

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/accounts/me`, `GET/POST /api/accounts`
- `POST /api/transactions/transfer`, `POST /api/transactions/request`
- `GET /api/transactions/history`
- `GET/POST/PATCH/DELETE /api/beneficiaries`
- `GET /api/admin/users`
- `GET /api/admin/transactions/pending`
- `PATCH /api/admin/transactions/{id}/approve`
- `PATCH /api/admin/accounts/{id}/status`

Registration validates a Bangladesh mobile number, a 10- or 17-digit NID, date
of birth, simulated OTP, and six-digit PIN. It generates an eight-digit
Customer ID and creates the selected savings/current account with a 1,000.00
welcome balance in one database transaction. The new user's KYC status is
`pending`. Login accepts Customer ID or mobile number plus PIN. Transfers lock
source and receiver accounts, require the simulated transaction OTP, validate
account status and funds, and update balances atomically. Deposit/withdraw
requests remain pending until an administrator approves or rejects them.
