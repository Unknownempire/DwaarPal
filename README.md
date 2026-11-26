<div align="center">

# DwaarPal

### Your society. Securely connected.

Manage society memberships, vehicle approvals, and everyday gate movements from one place.

**Java 21 · Spring Boot · PostgreSQL · React · TypeScript**

[Explore the screens](#explore-dwaarpal) · [Features](#features) · [Run locally](#run-locally) · [API reference](#api-endpoints) · [Frontend guide](frontend/README.md)

</div>

![DwaarPal resident dashboard with registered vehicles and illustrated welcome banner](docs/screenshots/resident-dashboard.jpg)

DwaarPal brings residents, society administrators, and security guards into dedicated web workspaces. Residents apply for membership and register vehicles, administrators review requests, and guards record vehicle entry and exit at their assigned gates.

This repository contains the Spring Boot REST API and a responsive React frontend. The screenshots show the local application with existing demo data. Screen capture does not establish that every business rule has passed integration testing; see the [verification checklist](docs/frontend-verification.md).

## Explore DwaarPal

### A place for every journey

The resident dashboard brings vehicle registration, approval status, membership filtering, and movement history links together. Vehicle cards use distinct images for cars, bikes, and scooters, with an outline icon for other vehicles.

### Your community at a glance

View society memberships, flat details, and application status. Join a society or leave an active membership with a confirmation step.

![Membership cards showing active and inactive society memberships](docs/screenshots/memberships.jpg)

### Review requests for your society

The administrator workspace displays the assigned society in a Managing banner. Search pending applications, review flat details, and approve requests or reject them with confirmation. Vehicle approvals use the same review interface.

![Administrator membership review with society banner, request search, and approval actions](docs/screenshots/admin-review.jpg)

### Keep your gate moving

Guards select a working gate, look up a registration number, and review vehicle and owner details before recording an entry or exit. Registration numbers use a number plate design with a blue IND strip.

<details>
<summary><strong>View the guard vehicle lookup screen</strong></summary>

![Guard vehicle lookup showing number plate, owner details, movement actions, and recent records](docs/screenshots/guard-lookup.jpg)

</details>

### Every journey, recorded

Search history by full or partial plate number and combine the search with All, Entries, or Exits filters. Records appear newest first, with aligned movement badges and compact number plates.

<details>
<summary><strong>View movement history</strong></summary>

![Movement history with plate search, entry and exit filters, and compact number plates](docs/screenshots/movement-history.jpg)

</details>

### A dedicated workspace for each role

Sign in with a phone number and password. The account's role determines the workspace. Public registration creates resident accounts; administrators and guards are provisioned through a trusted process.

<details>
<summary><strong>View the sign-in screen</strong></summary>

![DwaarPal sign-in screen](docs/screenshots/login.jpg)

</details>

## Features

| Workspace | Available features |
| --- | --- |
| Resident | Account registration, membership applications and status, society leave confirmation, vehicle registration, vehicle approval status, membership filtering, and own approved vehicle history |
| Administrator | Assigned society banner, pending membership and vehicle review, request search, approval and rejection, gate creation, and authorized movement history |
| Guard | Assigned society and gate selection, registration number lookup, vehicle and owner details, entry and exit recording, movement confirmation, and recent history |
| History | Case-insensitive full or partial plate search, movement type filters, manual refresh, newest-first ordering, and compact number plate display |
| Navigation | Responsive desktop sidebar and mobile navigation, consistent line icons, Account page, and Sign out |

### Membership and vehicle rules

- Public society, building, and flat catalogs support membership applications.
- Membership applications start as `PENDING`; an administrator can approve or reject them.
- Vehicle registration requires an active resident membership and starts as `PENDING`.
- Gate movements require an approved vehicle, active owner membership, and an authorized guard and gate.
- The backend checks the vehicle's current location before recording entry or exit.
- Membership leave retains the membership record as inactive.

### Authentication and access

- Stateless JWT bearer authentication protects API requests.
- Spring Security controls role access; services enforce society and resource permissions.
- Passwords are encoded with BCrypt.
- Frontend tokens are held in memory. Session expiry and sign out clear the local session and private query cache.
- Frontend admin pages require exactly one active society assignment. Guards with multiple assignments can choose from their assigned societies.
- Bean validation and centralized exception handling return application errors to callers.

## Built with

| Layer | Technologies |
| --- | --- |
| Backend | Java 21, Spring Boot 4.1.1, Spring MVC |
| Security | Spring Security, OAuth2 Resource Server JWT support, BCrypt |
| Data | PostgreSQL, Spring Data JPA, Hibernate |
| Migrations | Flyway |
| Frontend | React 19, TypeScript, Vite |
| Routing and server data | React Router, TanStack Query |
| Styling | Responsive CSS, SVG icons, and PNG assets |
| Build tools | Maven Wrapper, npm |

## Project structure

```text
frontend/
  src/
    app/                  Routes and role-specific workspace layout
    assets/               Vehicle and membership images
    components/           Shared UI and number plate display
    features/
      admin/              Society assignment and request review
      auth/               Registration, login, and session handling
      gates/              Admin gate creation
      memberships/        Membership applications, listing, and leave
      movements/          Guard lookup, entry/exit, and history
      societies/          Society, building, and flat selection
      vehicles/           Vehicle registration and listing
    lib/                  API request helpers
    styles.css            Theme and responsive layouts
src/main/java/            Backend controllers, services, repositories, DTOs, and entities
src/main/resources/       Application configuration and Flyway migrations
docs/                     Screenshots and verification documentation
```


## Run locally

### Prerequisites

- Java 21
- PostgreSQL
- Node.js 20 or later and npm for the frontend

Create a database, for example:

```sql
CREATE DATABASE society_vehicle_manager;
```

Configure these environment variables before starting the API:

| Variable | Example |
|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/society_vehicle_manager` |
| `DB_USERNAME` | `postgres` |
| `DB_PASSWORD` | Your local PostgreSQL password |
| `DWAARPAL_JWT_SECRET` | Base64-encoded secret key for HS256 signing |

Keep secrets out of source control. Generate a suitably long random key and provide its Base64 encoding as `DWAARPAL_JWT_SECRET`.

Start the application from the repository root:

```powershell
.\mvnw.cmd spring-boot:run
```

```bash
./mvnw spring-boot:run
```

By default, the API listens at `http://localhost:8080`. Flyway migrations are applied at startup, and Hibernate validates the resulting schema (`ddl-auto=validate`).

### Start the frontend

With the backend running, open another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. The Vite development proxy forwards `/api` requests to the backend. To change the backend address, copy `frontend/.env.example` to `frontend/.env.local` and set `API_PROXY_TARGET`.

For frontend configuration, session behavior, and production routing, see the [frontend guide](frontend/README.md).

## Authentication

Registration and login are public. All other endpoints require a bearer token unless noted in the endpoint table.

Register a resident:

```http
POST /api/users
Content-Type: application/json

{
  "name": "Rohan Mehta",
  "phone": "9876543210",
  "email": "rohan@example.com",
  "password": "change-me-123"
}
```

Log in with the registered phone number and password:

```http
POST /api/auth/login
Content-Type: application/json

{
  "phone": "9876543210",
  "password": "change-me-123"
}
```

The response contains `accessToken`, `tokenType` (`Bearer`), and `expiresIn` (seconds). Send the token on protected requests:

```http
Authorization: Bearer <accessToken>
```

Passwords are encoded with BCrypt. Registration always creates a `RESIDENT`; administrator and guard accounts must be provisioned through an appropriate trusted process. The API uses stateless JWT authentication and derives the acting user from the token rather than caller-supplied user IDs.

## API endpoints

Protected endpoints require `Authorization: Bearer <accessToken>`. Role access is enforced both in Spring Security and by service-level society/membership checks.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/users` | Public | Register a resident account |
| `POST` | `/api/auth/login` | Public | Authenticate with phone and password; return a JWT |
| `GET` | `/api/societies` | Public | List societies |
| `GET` | `/api/societies/{societyId}/buildings` | Public | List buildings in a society |
| `GET` | `/api/buildings/{buildingId}/flats` | Public | List flats in a building |
| `POST` | `/api/memberships` | Resident | Apply to join a society and flat |
| `GET` | `/api/memberships/mine` | Resident, admin, guard | List own memberships: all statuses for residents, active assignments for staff |
| `GET` | `/api/memberships/pending?societyId={id}` | Admin | List pending applications for an authorized society |
| `PATCH` | `/api/memberships/{membershipId}/decision?decision={ACTIVE\|REJECTED}` | Admin | Approve or reject a pending application |
| `PATCH` | `/api/memberships/{membershipId}/leave` | Resident | End own active membership |
| `POST` | `/api/vehicles?membershipId={id}` | Resident | Register a vehicle for own active membership |
| `GET` | `/api/vehicles/my-vehicles` | Resident | List own vehicles |
| `GET` | `/api/vehicles/{registrationNumber}` | Resident, guard, admin | Look up a vehicle if authorized for its society |
| `GET` | `/api/vehicles/pending?societyId={id}` | Admin | List pending vehicles for an authorized society |
| `PATCH` | `/api/vehicles/{registrationNumber}/status?societyId={id}&updateStatus={APPROVED\|REJECTED}` | Admin | Approve or reject a pending vehicle |
| `POST` | `/api/vehicles/{registrationNumber}/entry-exit?entryExitType={ENTRY\|EXIT}&gateId={id}` | Guard | Record vehicle movement at an authorized society gate |
| `GET` | `/api/gates?societyId={id}` | Guard | List gates for an authorized society |
| `POST` | `/api/societies/{societyId}/gates` | Admin | Create a gate in an authorized society |
| `GET` | `/api/entry-exit/history` | Admin, guard | List movement history for societies where the user has active membership |
| `GET` | `/api/entry-exit/vehicles/{registrationNumber}/history` | Resident, guard, admin | View a vehicle's history when authorized for its society |

Vehicle types are `CAR`, `BIKE`, `SCOOTER`, and `OTHER`. Vehicle approval statuses are `PENDING`, `APPROVED`, `REJECTED`, and `INACTIVE`; membership statuses are `PENDING`, `ACTIVE`, `REJECTED`, and `INACTIVE`. Movement types are `ENTRY` and `EXIT`.

## Example: apply for a membership

After registering and logging in, use the JWT to submit a society ID and flat ID from the public location catalogs:

```http
POST /api/memberships
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "societyId": 2,
  "flatId": 14
}
```

The request starts as `PENDING`. The selected flat must belong to the selected society, and a resident cannot have another pending or active membership in that society.

## Example: register a vehicle

An active resident membership is required. Registration starts with `PENDING` approval and an unknown location status.

```http
POST /api/vehicles?membershipId=1
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "registrationNumber": "DL01AB1234",
  "type": "CAR",
  "company": "Toyota",
  "model": "Fortuner"
}
```

Registration numbers are trimmed and normalized to uppercase. A vehicle registration number can only be registered once.

## Data model

- **Society**, **Building**, and **Flat** provide the location hierarchy.
- **User** stores an account, role, and account status.
- **Membership** links a user to a society and flat, including application, review, and end history. Multiple residents can share a flat; a user can have at most one active membership per society.
- **Vehicle** belongs to a membership and stores vehicle details, approval status, and current location status.
- **Gate** belongs to a society.
- **EntryExitRecord** records the vehicle, gate, guard, movement type, and timestamp.

## Current scope and limitations

- A responsive web frontend is available in `frontend/`; no native mobile app is included. See its README for supported workflows and current integration limits.
- Public registration creates resident accounts. The current API does not expose public admin or guard provisioning.
- Movement history endpoints do not currently expose pagination or date/filter query parameters.
- Plate search and movement type filters run in the browser on the downloaded history records.
- Staff history includes all societies where the user has active membership; records do not currently identify the society.
- Vehicle lookup does not expose current location. A successful movement response confirms location at the time of recording.
- Admin gate listing and gate activation controls are not available in the current API.
- History timestamps do not include timezone offsets.
- Reloading the frontend requires signing in again. Frontend sign out clears the local session; issued JWTs remain valid until expiry.
- No automated integration test coverage for all role and movement rules is documented yet.
- Configure database credentials and the JWT signing secret securely for each environment before deployment.

---

**DwaarPal** — Community access, made simple.
