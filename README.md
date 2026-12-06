# Reading List Application (Multi-User & JWT Auth)

Full-stack multi-user Reading List application built with **MongoDB**, **Mongoose**, **Express 5**, and **React 19**, featuring JWT authentication, role-based authorization (`user` and `admin`), per-user book ownership isolation, normalized `Author` references (`populate`), tag filtering, pagination with `X-Total-Count`, and aggregation statistics.

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, Mongoose 8, MongoDB 7 (via Docker Compose), `bcrypt`, `jsonwebtoken`
- **Frontend:** React 19, React Router, Context API, Vite

## Environment Variables (`server/.env`)

- `PORT` – Backend server port (default: `3001`)
- `MONGO_URI` – MongoDB connection string
- `JWT_SECRET` – Signing secret for JWT tokens (**must be at least 32 characters**)
- `JWT_EXPIRES_IN` – Token expiration duration (e.g., `7d`)
- `ADMIN_EMAIL` – Admin account email used by `seed-admin`
- `ADMIN_PASSWORD` – Admin account password used by `seed-admin`

## Setup & Running Locally

1. **Start MongoDB:** `docker compose up -d`
2. **Seed Sample Users & Books:** `cd server && npm install && npm run seed`
3. **Seed Admin User:** `npm run seed-admin`
4. **Run Backend:** `npm run dev`
5. **Run Frontend:** `cd client && npm install && npm run dev`

## API Endpoints

### Public & Authentication Endpoints
- `GET /api/health` – Server & MongoDB health check
- `POST /api/auth/register` – Register a new `user` account (72-byte max password) and return `{ token, user }`
- `POST /api/auth/login` – Authenticate credentials and return `{ token, user }` (`401` with `WWW-Authenticate: Bearer` on invalid credentials)
- `GET /api/auth/me` – Return the currently authenticated user profile
- `POST /api/auth/logout` – Stateless logout endpoint

### Protected Resource Endpoints (Bearer Token Required)
- `GET /api/authors` | `GET /api/authors/:id` – Available to all authenticated users
- `POST /api/authors` | `PUT /api/authors/:id` | `DELETE /api/authors/:id` – Restricted to `admin` role (`403` for regular users)
- `GET /api/books` – Returns books owned by the current user (`admin` sees all), supporting `q`, `author`, `genre`, `read`, `tag`, `sort`, `page`, `limit` + `X-Total-Count` header
- `POST /api/books` | `GET /api/books/:id` | `PUT /api/books/:id` | `DELETE /api/books/:id` – Enforces per-user ownership (`404` when accessing another user's book; `admin` can manage all)
- `GET /api/stats` – Aggregation pipeline returning scoped `total`, `read`, `unread`, `averageRating`, and `byGenre`

## Verification

Run the automated end-to-end verification suite against the running MongoDB container:

```bash
node --env-file=server/.env scripts/verify-e2e.js
