# Method Attendance Web

React, Vite and TypeScript frontend for Method Staff Attendance.

## Local setup

1. Copy `.env.example` to `.env` if the API is not using its default URL.
2. Install dependencies with `npm install`.
3. Start the backend API and MongoDB.
4. Run `npm run dev`.

The login screen uses Method White (`#FFFCFA`), Method Black (`#141414`) and the supplied official monogram. Neue Haas Grotesk is referenced first, with system fallbacks until the licensed webfont files are supplied.

Implemented modules: secure login, authenticated application shell, dashboard, responsive staff management, weekly attendance, review/close, payroll report archive, email settings and two-step manual report delivery.

Production builds always use the same-origin `/api/v1` endpoint. Development may override the API with `VITE_API_URL` in the ignored local `.env`.

## Commands

- `npm run dev` — Vite development server
- `npm run build` — type check and production build
- `npm run typecheck` — strict type check
- `npm test` — unit tests
