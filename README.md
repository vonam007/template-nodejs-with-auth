# UCPC Backend (template-nodejs-with-auth)

A small Express + Sequelize backend template for handling user registration, team management, and admin operations. It provides JWT-based authentication, user/team/process models, CSV export utilities, and admin APIs.

## Quick overview

- Node + Express API using Sequelize ORM (Postgres recommended).
- Authentication: JWT access tokens and optional refresh-token rotation.
- Email sending for registration and password reset flows (via SMTP / Gmail).

## Project structure

- `src/server.js` — application entry point
- `src/controllers/` — HTTP handlers (auth and API controllers)
- `src/services/` — business logic and data operations
  - `authService.js` — authentication flows (login, register, forgot/reset, refresh, logout)
  - `apiService.js` — user/team/process management, CSV generation, admin operations
- `src/libs/` — small utilities
  - `JWTActions.js` — JWT generation/verification and permission middleware
  - `util.js` — helpers (date formatting, template replacement, PIN generation)
  - `checkWhiteList.js` — whitelist utilities used by auth
- `src/models/` — Sequelize models and associations
- `src/migrations/`, `src/seeders/` — DB migrations and seeders (sequelize-cli)

## Environment variables

Create a `.env` file at the project root. Important variables:

- APP
  - `PORT` (default: 5003)
  - `NODE_ENV` (development|production)

- Database
  - `DB_DIALECT` (e.g. `postgres`)
  - `DB_HOST`
  - `DB_PORT`
  - `DB_USER`
  - `DB_PASSWORD`
  - `DB_DATABASE`

- JWT
  - `JWT_SECRET`
  - `JWT_EXPIRES_IN` (e.g. `1d`)
  - `RESET_PASSWORD_EXPIRE_TIME` (e.g. `1h`)

- Email (SMTP)
  - `EMAIL`
  - `EMAIL_PASSWORD`
  - `EMAIL_NAME`

- Refresh tokens (optional)
  - `REFRESH_TOKEN_EXPIRES_DAYS` (optional, integer days; default: `7`)

- Client
  - `REACT_APP_API_URL` (optional)

## Installation & local run (Windows cmd.exe)

1. Install dependencies

```cmd
npm install
```

2. Set up `.env` with database and email configuration.

3. Run migrations (if using `sequelize-cli`):

```cmd
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

4. Start the app in development

```cmd
npm run start
```

The `start` script runs `nodemon --exec babel-node src/server.js` (see `package.json`).

## API (high level)

Base path: `/api/v1`

Auth endpoints (in `authRoutes`):
- `POST /register` — create a new user
- `POST /login` — authenticate and receive access token (and refresh token when enabled)
- `POST /forgot-password` — request password reset (sends PIN by email)
- `PUT /resetPasswordByUser` — reset password with PIN
- `POST /refresh-token` — exchange a refresh token for a new access token (and rotated refresh token)
- `POST /logout` — revoke a refresh token

Other API endpoints (examples, implemented in `apiController`):
- User and team management (get users, get user by id, update user info)
- Admin actions (confirm payment, reset user password, delete user)

Refer to controllers and routes for full endpoint list and request/response shapes.

## Refresh token notes

- If enabled, login returns a `refresh_token` that is persisted in the database. The refresh endpoint validates and rotates refresh tokens to improve security.
- Use the `x-refresh-token` header or `{ "refreshToken": "..." }` body when calling the refresh or logout endpoints.

## Development notes

- The project uses ES modules and Babel for development (`@babel/node`). Production deployments should transpile source code or run with a compatible runtime.
- Ensure your database is available and migrations are applied before starting the app.

## Troubleshooting

- If you see errors about missing tables/models, create and run the Sequelize migrations.
- If emails fail, verify SMTP credentials and that less-secure app access or proper app password is configured for the provider.
