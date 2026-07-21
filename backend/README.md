# Method Attendance API

Node.js, Fastify, TypeScript and MongoDB backend for Method Staff Attendance.

## Local setup

1. Copy `.env.example` to `.env` and adjust `MONGODB_URI`.
2. Install dependencies with `npm install`.
3. Start MongoDB.
4. Create the first administrator with `npm run seed:admin` after replacing the example admin values.
5. Start the API with `npm run dev`.

The API listens on `http://127.0.0.1:3000` by default. The browser session is an opaque random token; only its SHA-256 hash is stored in MongoDB and the raw token is held in an `httpOnly` cookie.

Implemented modules: secure session authentication, staff management, weekly attendance, automatic calculations, review/close, immutable weekly versions, PDF/Excel payroll reports and audit events.

## Commands

- `npm run dev` — development server
- `npm run build` — production TypeScript build
- `npm run typecheck` — strict type check
- `npm test` — unit tests
- `npm run seed:admin` — one-time administrator creation
