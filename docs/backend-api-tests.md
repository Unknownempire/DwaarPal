# Backend API tests

## Run

From the repository root in PowerShell:

```powershell
.\mvnw.cmd '-Dtest=com.pranav.society_vehicle_manager.api.*Test' package
```

This runs the API test package and creates the Spring Boot jar. The selector intentionally excludes the existing `SocietyVehicleManagerApplicationTests` full application context test, which requires the application's database/environment configuration. It does not disable any test in the API package.

For one suite, use e.g. `'-Dtest=GateListingTest'`. For one endpoint within a shared suite, use e.g. `'-Dtest=MembershipApiTest#apply*'`.

Surefire reports are written to `target/surefire-reports`. The most recent cumulative implementation run passed **150 tests, zero failures, zero errors, zero skipped**, with `BUILD SUCCESS` on 1 December 2026.

## What the tests exercise

The tests use `@WebMvcTest` and MockMvc with the application's real Spring Security configuration, controllers, exception handlers, services, validation and response mappers. Repository interfaces are mocked to provide isolated fixtures and to check query scope and rejected writes. The application is not started on a network port.

Protected request tests use synthetic identities through a mocked JWT decoder. Login tests exercise the real authentication manager, user details service, BCrypt password verification, JWT service and signing key; a real decoder then checks the resulting JWT signature and claims. Signing keys are generated at runtime. Local test credentials are not read.

## Endpoint coverage

All 20 controller endpoints were added sequentially, running the accumulated API tests and packaging successfully before starting the next endpoint.

| Endpoint | Test suite | Main cases |
| --- | --- | --- |
| `GET /api/gates` | `GateListingTest` | All three roles with active membership, society scoping, empty list, inactive account, anonymous caller, missing records and invalid parameters |
| `POST /api/societies/{societyId}/gates` | `GateCreationTest` | Assigned admin, trimmed name, correct society, staff/resident rejection, inactive admin, unassigned admin, invalid bodies and missing society |
| `POST /api/memberships` | `MembershipApiTest` | Pending request, timestamp/owner/flat, duplicate pending/active application, mismatched flat/society, required inputs, inactive resident and staff rejection |
| `GET /api/memberships/mine` | `MembershipApiTest` | All roles, authenticated user scope, resident versus staff repository queries, empty result, inactive and anonymous callers |
| `GET /api/memberships/pending` | `MembershipApiTest` | Society/pending query scope, unassigned admin, non-admin roles and missing society |
| `PATCH /api/memberships/{membershipId}/decision` | `MembershipApiTest` | Approve/reject, reviewer/time, invalid decisions, repeated processing, unassigned admin, inactive resident and duplicate active membership |
| `PATCH /api/memberships/{membershipId}/leave` | `MembershipApiTest` | Owner leaving, ended timestamp, non-active state, other owner, staff and missing membership |
| `POST /api/vehicles` | `VehicleApiTest` | Plate normalization, pending/unknown initial state, duplicate plate, other owner's membership, non-active memberships, staff and missing body fields |
| `GET /api/vehicles/{registrationNumber}` | `VehicleApiTest` | Owner/assigned staff, normalized lookup, other owner/unassigned staff, inactive owner membership, missing vehicle and anonymous caller |
| `GET /api/vehicles/my-vehicles` | `VehicleApiTest` | Authenticated resident query scope, empty result, staff and inactive resident |
| `GET /api/vehicles/pending` | `VehicleApiTest` | Society/pending/active-membership query scope, unassigned admin, non-admin roles and missing society |
| `PATCH /api/vehicles/{registrationNumber}/status` | `VehicleApiTest` | Approve/reject, cross-society vehicle, unassigned admin, inactive owner membership, repeated processing and invalid decision |
| `POST /api/vehicles/{registrationNumber}/entry-exit` | `VehicleApiTest` | Entry/exit from unknown, recorded guard/gate/time/location, duplicate movement, wrong society gate, unapproved vehicle, unassigned guard, inactive membership, other roles and missing gate |
| `GET /api/entry-exit/history` | `HistoryApiTest` | Admin/guard, only active assigned societies, deduplicated societies, no assignments, resident and inactive account |
| `GET /api/entry-exit/vehicles/{registrationNumber}/history` | `HistoryApiTest` | Owner/assigned staff, normalized lookup, response mapping, other owner/unassigned staff, missing vehicle, anonymous and inactive callers |
| `GET /api/societies` | `CatalogApiTest` | Public access, location fields and empty catalog |
| `GET /api/societies/{societyId}/buildings` | `CatalogApiTest` | Public access, requested society query, unknown society returning empty and invalid ID |
| `GET /api/buildings/{buildingId}/flats` | `CatalogApiTest` | Public access, requested building query, flat response fields, unknown building returning empty and invalid ID |
| `POST /api/users` | `RegistrationApiTest` | Public registration, forced resident role, active account, normalization, BCrypt hashing, no password response, duplicate phone/email and validation |
| `POST /api/auth/login` | `LoginApiTest` | All roles, signed JWT/subject/issuer/role/TTL, wrong password, unknown/inactive account and required credentials |

## Limits and remaining verification

These are focused API regression tests, not exhaustive coverage of every possible input. Mocked repositories do not verify SQL, database constraints, Flyway migrations, transaction commit/rollback, JPA dirty checking or concurrent updates. In particular, movement tests verify the in-memory location change and saved record, not that Hibernate persists that location change. Mocked JWT decoding on protected requests does not verify rejection of expired or tampered bearer tokens.

The public catalog currently returns an empty array for a missing parent ID; the tests record that behavior. Gate listing intentionally includes both active and inactive gates with an `active` boolean. New gates default to active. Tests assert both statuses for all roles and reject entry/exit through inactive gates before location changes or movement saves. Guards' working-gate dropdown filters out inactive gates; this frontend behavior has build validation but no automated UI test.

## Gate status: local verification

`V2__gate_active_status.sql` adds `gates.active BOOLEAN NOT NULL DEFAULT TRUE`, preserving existing gates as active. Restart the backend to let Flyway apply it; the isolated API tests do not apply this migration to PostgreSQL. The UI shows gate status but has no activation/deactivation action yet.

After restarting, use Postman to verify creation returns `active: true` and listing includes the status. In the local test database, mark a test gate inactive, then verify both ENTRY and EXIT through it return `400` with the inactive-gate message, no new movement is stored, and vehicle location stays unchanged. Verify an active gate still records a valid movement. Check that all roles can see status in their society's gate list and that guards cannot select inactive gates.

Live Postman checks against the local backend and PostgreSQL remain necessary under the project API completion workflow. Passing this suite alone does not mark APIs or tracked fixes as verified in Postman. No bug-tracker entries or implementation fixes were made as part of adding these tests.
