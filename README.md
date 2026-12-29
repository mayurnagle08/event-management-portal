# Event Management Portal — Full Stack Assignment

React + Express + PostgreSQL + Prisma implementation.

## Requirements
- Node.js 20+ (18.18+ should also work)
- PostgreSQL 14+
- npm

## 1. Configure database
Create a PostgreSQL database:
```sql
CREATE DATABASE event_portal;
```
Copy `.env.example` to `backend/.env` and update `DATABASE_URL` and `JWT_SECRET`.
Example:
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/event_portal?schema=public"
JWT_SECRET="use-a-long-random-secret"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

## 2. Start backend
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
API: http://localhost:5000/api/health

Seeded admin: `admin` / `Admin@12345` — change this password before any real deployment.

## 3. Start frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## API endpoints
Public:
- `POST /api/auth/login` `{ "username":"admin", "password":"Admin@12345" }`
- `GET /api/events?timeZone=Asia/Kolkata` — only events whose publishAt <= server current UTC time

Authenticated (Bearer token):
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/admin/events?status=all|published|waiting|trash`
- `POST /api/events` multipart: title, description, categoryId, publishAt (ISO-8601 with offset), photos (up to 10 image files)
- `PATCH /api/events/:id` JSON partial update
- `DELETE /api/events/:id` soft delete (default)
- `DELETE /api/events/:id?permanent=true` permanent delete
- `POST /api/events/:id/restore`
- `GET /api/categories`
- `POST /api/categories` `{ "name":"AI", "parentId":"<category UUID or null>" }`
- `DELETE /api/categories/:id`

## Important design decisions
- Store publication timestamps as PostgreSQL `timestamptz` via Prisma `DateTime`; send ISO-8601 timestamps with offset and store UTC instants. Browser `toLocaleString()` displays local time. The public endpoint validates the requested IANA timezone and returns it as metadata; filtering is based on the absolute UTC instant, not server-local time.
- Public event API filters unpublished and soft-deleted records at database level. Hiding content only in the browser would be insecure.
- Single active login: a successful login creates a new session and deletes prior sessions for that user. Socket.IO notifies the old browser; the old token also fails the next API request because its session row no longer exists.
- Passwords are bcrypt hashed. Login has a rate limiter. Zod validates input. Multer restricts uploads by size/count and image MIME type.
- Soft delete preserves the event record. Permanent delete cascades media metadata and attempts to remove uploaded files.
- Category tree is a self-referencing relation.

## Notes / production hardening
This is an assignment-ready starter, not a hardened public deployment. Add CSRF protection if using cookies, refresh-token rotation if needed, strict file content sniffing and malware scanning, pagination, audit logs, ownership/role authorization, and cloud object storage. In production, serve media from private/object storage with controlled access. Ensure the deployment proxy and CORS origins are configured correctly.
