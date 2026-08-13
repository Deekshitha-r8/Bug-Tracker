# BugTrack — Interview Walkthrough

This document prepares you to explain, demo, and answer interview questions about the BugTrack project.

## Project Summary
- Single-repo Node.js + Express backend, MySQL database, and a small vanilla JS frontend under `public/`.
- Core purpose: report, assign, track, comment on, and close bugs with role-aware flows (tester, developer, admin).
- Recent UI: brutalist theme, distinct `Tester Portal` and `Developer Portal` with role-specific actions (`Close`, `Mark Fixed`).

---

## Key Components & Files
- Backend: `server.js` — Express app, REST API endpoints, JWT auth middleware.
- Frontend: `public/index.html`, `public/app.js`, `public/style.css` — UI, client-side API calls, role portal logic.
- DB schema: MySQL tables: `users`, `bugs`, `comments`, `bug_history` (see `database.sql`).
- Entry script: `npm start` runs `server.js` (listens on port 3000).

---

## Main Functions / Routes (what they do)
- `POST /api/auth/register` — create a new user (role: tester/developer/admin).
- `POST /api/auth/login` — authenticate user; returns JWT and user info.
- `GET /api/me` — return user info from JWT (used by frontend to show role UI).
- `GET /api/users` — list users (used for assignee dropdown).
- `GET /api/bugs` — list bugs (filters: status, priority, search).
- `POST /api/bugs` — create a bug (reported_by set from token).
- `GET /api/bugs/:id` — get full bug details (including reporter/assignee names).
- `PUT /api/bugs/:id` — update bug status/priority/assignee; also logs history.
- `DELETE /api/bugs/:id` — admin-only delete.
- `POST /api/bugs/:id/comments` & `GET /api/bugs/:id/comments` — comments API.
- `GET /api/bugs/:id/history` — changelog for the bug.
- `GET /api/dashboard/stats` — aggregated counts for dashboard.

---

## Database (high level)
- `users(id,name,email,password,role)` — password hashed with `bcryptjs`.
- `bugs(id,title,description,priority,reported_by,assigned_to,status,created_at)`.
- `comments(id,bug_id,user_id,comment,created_at)`.
- `bug_history(id,bug_id,user_id,action,old_value,new_value,created_at)`.

Why MySQL? Simple relational fit: users, bugs, comments have clear relations and transactions; portable and easy for internships.

---

## Authentication & Security
- JWT tokens (`jsonwebtoken`) used for stateless auth; token stored in `localStorage` on client (simple demo approach).
- `auth` middleware verifies token and attaches `req.user`.
- Passwords hashed with `bcryptjs` (salted hash).
- Role-based access via `roles()` middleware wrapper for admin-only endpoints.

Common interview talking points:
- Trade-offs of client-side token storage (simplicity vs XSS risk); mitigation: use short TTLs, HttpOnly cookies in production.
- Why bcrypt: adaptive hashing to resist brute-force.

---

## Frontend Behavior
- `public/app.js` contains `api()` wrapper for fetching with auth headers, user/session UI flows, and DOM updates.
- Role-aware UI: `renderRolePortal()` sets a big banner (`Tester Portal` or `Developer Portal`), hides/shows report form and action buttons.
- Tester flow: sees `Close` button when a bug status is `Fixed`.
- Developer flow: sees `Mark Fixed` button to set bug status to `Fixed`.
- UI theme: brutalist CSS in `public/style.css` (heavy borders and contrast) to make roles visually distinct.

How to demo UI quickly: login as developer and tester in separate browsers/incognito windows to show differences.

---

## Bug Lifecycle & Workflow
1. Reporter/Testers: create bug via `Report a Bug` form → status `Open`.
2. Project triage: admin/dev assigns bug → status updates to `Assigned`.
3. Developer: picks up bug → updates status to `In Progress` while working.
4. Developer: once done, sets status `Fixed` (via `Mark Fixed`).
5. Tester: verifies fix; if successful, clicks `Close` → status `Closed`.
6. At each update, `bug_history` records changes for traceability; comments can hold reproduction steps or notes.

Interview angle: explain atomic actions, audit trail, and how traces help debugging/release notes.

---

## How the Code Implements This (quick walkthrough)
- `auth(req,res,next)` extracts bearer token, verifies via `jwt.verify`, attaches `req.user`.
- `roles(...allowed)` returns middleware checking `req.user.role` in allowed list.
- `PUT /api/bugs/:id` reads existing bug, applies changes, and conditionally inserts `bug_history` rows when status/assignee changes.
- Frontend `openBug(id)` fetches `/api/bugs/:id`, populates detail pane, and shows role-specific buttons based on `currentUser.role` and bug status.

Be ready to point to these lines if asked (e.g., show `PUT /api/bugs/:id` in `server.js`).

---

## Typical Interview Questions & Suggested Answers
Q: Why did you choose JWT for authentication?
A: JWT is simple for small apps and stateless servers. It keeps backend simple since session state isn't stored server-side. For production we'd use HttpOnly cookies and short TTLs to mitigate XSS.

Q: How did you handle authorization?
A: I attach `req.user` from a verified token and use a `roles()` middleware to gate admin routes. Frontend also hides role-specific UI but server still enforces roles.

Q: How would you scale this app?
A: Introduce connection pooling (already using `mysql2/promise` pool), move sessions to a shared store if needed, add horizontal scaling behind a load balancer, move DB to managed RDS with read replicas, and implement pagination and caching for /api/bugs.

Q: How would you add automated testing?
A: Add unit tests for controllers and middleware using Jest or Mocha; integration tests using a test MySQL instance (or in-memory DB), and end-to-end tests with Playwright or Cypress to validate flows like login→create→fix→close.

Q: What security improvements would you make?
A: Use HttpOnly secure cookies for JWTs, add CSRF protection, validate and sanitize inputs more strictly, enforce strong password rules, rate-limit auth endpoints, and configure HTTPS, CSP, and security headers.

Q: How would you support file uploads or attachments?
A: Add an attachments table, store files in S3 (or similar) and store references in DB; validate types/sizes; use signed URLs for secure downloads.

---

## How to Run & Demo Locally (short)
1. Install deps: `npm install`.
2. Ensure MySQL DB is running and configured; import `database.sql`.
3. Start server: `npm start`.
4. Visit `http://localhost:3000`, register a `developer` and a `tester`, and step through the lifecycle.

Commands (copy/paste):
```bash
npm install
npm start
# open http://localhost:3000
```

---

## Troubleshooting Tips
- API errors: check server logs in terminal running `node server.js`.
- DB connection: verify `DB_*` env vars or default `bugtracker` DB exists.
- Token issues: delete `bugToken` from `localStorage` and re-login.

---

## Potential Improvements / Roadmap (good to mention in interviews)
- Replace `localStorage` JWT with secure cookies and refresh tokens.
- Add tests (unit/integration/e2e).
- Implement pagination and better search for `/api/bugs`.
- Add file attachments and labels, and more states (e.g., `Reopened`).
- Add notifications (email/Slack) on status changes.
- CI/CD pipeline and containerization for production deployment.

---

## Short Talking Points (elevator answers)
- "It's a full-stack internship project: Node/Express backend, MySQL, and vanilla JS frontend."
- "Role-based UX: testers and developers see different portals and actions; server enforces roles too."
- "Audit trail: every status/assignee change is logged in `bug_history` for traceability."

---

If you'd like, I can also:
- Add a short slide or demo script to guide a live demo.
- Create unit/integration tests for the `PUT /api/bugs/:id` flow.


---
