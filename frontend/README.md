# DwaarPal frontend

A responsive React + TypeScript app connected to the existing Spring Boot API. No sample accounts, fake approvals, or mock history are bundled.

## Run locally

1. Start PostgreSQL and the backend using the root README. The API normally runs at `http://localhost:8080`.
2. In this directory, run `npm ci`, then `npm run dev`.
3. Open `http://127.0.0.1:5173`.

The Vite development proxy forwards `/api` to the backend. This avoids adding permissive CORS rules. To change the backend address, copy `.env.example` to `.env.local` and set `API_PROXY_TARGET`. This setting is used by the development server, not embedded in browser code.

`npm run build` performs strict TypeScript checking and produces `dist/`. `npm run typecheck` checks types without building. `npm run format` keeps the code layout consistent using Prettier. No automated test runner is configured yet.

Vite 6 is used for compatibility with the installed Node 20.9 runtime ([Vite's Node support](https://vite.dev/blog/announcing-vite6)). Move to a current Node LTS and a supported current Vite version before public deployment; this is a local integration build, not a deployment claim.

## Start reading here

```text
src/main.tsx                         Starts React, router, query cache and auth
src/app/App.tsx                      Routes, role checks and workspace layout
src/features/auth/AuthContext.tsx    In-memory session and expiry
src/lib/api.ts                      Fetch, bearer header and API errors
src/features/memberships/            Membership list, application and leave
src/features/vehicles/               Resident vehicles and registration
src/features/admin/ReviewPage.tsx    Admin membership and vehicle decisions
src/features/admin/AdminWorkspace.tsx Loads and shares the admin's assigned society
src/features/gates/GatePage.tsx      Admin gate creation
src/features/movements/              Guard lookup, recording and history
src/features/societies/              Public society selection
src/components/                     Small shared UI pieces
src/styles.css                      Theme and responsive layouts
```

Follow one example: `VehicleRegistrationPage` collects validated inputs, its mutation calls `api()`, Spring Boot checks the membership and saves the vehicle, then the mutation invalidates the vehicle query. The vehicle list fetches the new state from the server. The form never decides whether the vehicle is approved.

For now, hooks stay beside the screen that uses them. Separate `api.ts` files exist only where requests or types are reused. There is no generic service layer, extra state library, or empty folder scaffold. Native forms and one stylesheet keep the first review manageable. Extract components when reuse or size warrants it.

## Session and authorization

- Login uses phone and password. Registration creates residents only.
- Tokens stay in memory, never browser storage. Reloading requires sign-in again.
- JWT claims select the workspace; this decoding is not signature verification. Spring Boot validates every protected request and resource permission.
- Expiry, a protected request's `401`, and logout clear the session and private query cache.
- `403` is an access error, not a reason to discard a valid session.
- The admin workspace calls `/memberships/mine` before mounting society tabs. It automatically uses exactly one active assignment for membership reviews, vehicle approvals and gate creation. No admin society selector is shown, and a `society` URL parameter cannot change the assignment. Zero or multiple active assignments block these tabs with an explanation; Account/sign-out remains accessible.
- Guards also load `/memberships/mine`. A single active society is automatic; multiple assignments offer a selector containing only those societies. The public catalog remains available for resident applications. The API still checks every protected operation.
- Use a trusted process to provision admin and guard accounts. Never make public registration choose its own role.

## Existing backend limits

This frontend deliberately exposes supported workflows without claiming the planned backend improvements have been implemented:

| Limitation | Current behavior |
| --- | --- |
| No profile read/update endpoint | Account page shows role, account ID and session expiry |
| Vehicle DTO omits location | No invented inside/outside indicator; movement response confirms location at recording time |
| No admin gate listing or gate activation API | Admin screen creates gates only; no activation toggle |
| Staff history covers all authorized societies, without society identity | Feed is labelled accordingly, not falsely filtered by selected society |
| No history pagination/filter API | Type filter operates on the complete downloaded list; suitable for the current demo dataset |
| Timestamps lack timezone offsets | Display server wall-clock time, explicitly labelled |
| No refresh-token or logout endpoint | In-memory sign-out only; previously issued tokens remain valid until expiry |

Gate movement writes are never automatically retried. If a network/server failure makes the result uncertain, inspect history before resubmitting. Multiple clients can still race; backend locking/idempotency must be reviewed before real gate operations.

## Verification and next changes

See `../docs/frontend-verification.md` for the manual checklist and the remaining API work. Postman verification is still required; a successful frontend build does not prove live API behavior.

Review API changes one at a time: implement, run Postman, resolve failures, retest, then connect the screen. The user has verified the updated `/memberships/mine` API. Highest-value remaining backend changes are vehicle location in its DTO, admin gate listing, and persisted gate activation. Enforcing one society per admin in the backend remains a separate deferred change; this frontend does not grant or repair assignments. New database changes need a new Flyway migration.

## Production routing

Serve `dist/` over HTTPS. Route `/api/*` to Spring Boot before the SPA fallback; route other non-file URLs to `index.html` so direct links work. Vite's development proxy does not exist in the production build. Do not use `npm run preview` as a production server. Keep database credentials and JWT signing secrets exclusively on the backend.
