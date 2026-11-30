# Reading List — MongoDB, Mongoose & Author Relations (Assignment 10)

Full-stack Reading List application migrated from in-memory/file storage to **MongoDB** with **Mongoose**, featuring a normalized `Author` collection, `Book` references (`populate`), tag filtering, pagination with `X-Total-Count`, aggregation statistics, and centralized error handling.

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, Mongoose 8, MongoDB 7 (via Docker Compose)
- **Frontend:** React 19, Vite

## Setup & Running Locally

1. **Start MongoDB:** `docker compose up -d`
2. **Seed & Run Backend:** `cd server && npm install && npm run seed && npm run dev`
3. **Run Frontend:** `cd client && npm install && npm run dev`

## API Endpoints

- `GET /api/health` — Server & MongoDB health check
- `GET /api/authors` | `POST /api/authors` | `GET /api/authors/:id` | `PUT /api/authors/:id` | `DELETE /api/authors/:id`
- `GET /api/books` — Supports `q`, `author`, `genre`, `read`, `tag`, `sort`, `page`, `limit` + `X-Total-Count` header
- `POST /api/books` | `GET /api/books/:id` | `PUT /api/books/:id` | `DELETE /api/books/:id`
- `GET /api/stats` — Aggregation pipeline returning `total`, `read`, `unread`, `averageRating`, and `byGenre`

## Verification Sample (`curl --include`)

```http
GET /api/stats HTTP/1.1
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":9,"read":6,"unread":3,"averageRating":4.67,"byGenre":{"fantasy":2,"fiction":3,"history":1,"non-fiction":1,"science":2}}
