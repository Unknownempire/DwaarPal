# Frontend verification

The frontend uses existing APIs; no backend API or migration was changed. These checks are for the user to run. Do not put real passwords or tokens in screenshots or test reports.

## Review in small steps

1. Read `frontend/src/lib/api.ts` and `frontend/src/features/auth/AuthContext.tsx`.
2. Trace login: form → login API → memory session → role workspace.
3. Trace a membership application and its admin decision.
4. Trace vehicle registration and its admin approval.
5. Trace guard gate selection, lookup, entry/exit and confirmation.
6. Review history and the documented backend limitations.

## Manual checks

| Workflow | Scenario | Expected result |
| --- | --- | --- |
| Connectivity | Backend stopped | Visible server error; no fake success |
| Registration | Valid resident, invalid email, short password, duplicate phone | Only valid registration succeeds; validation/conflict errors visible |
| Login | Correct/incorrect credentials; each provisioned role | Correct workspace or useful error; public signup cannot create staff |
| Session | Reload, expiry, logout, protected `401`, forbidden `403` | Reload/expiry/logout/401 require login; 403 keeps session; no private records carry into a new login |
| Routing | Open another role's URL; use Back; open unknown route | Role check, predictable navigation, useful not-found screen |
| Membership | Select society → building → flat, then change society/building | Dependent choices reset; stale flats cannot be submitted |
| Application | Submit, submit duplicate, approve/reject as authorized admin | Real status returned; duplicate rejected; queues refresh |
| Membership leave | Cancel then confirm; inspect affected vehicles | Cancel writes nothing; confirmed leave refreshes membership and vehicle data |
| Vehicle | No active membership, valid registration, duplicate registration | Registration requires active membership; duplicate is rejected |
| Admin review | Wrong society, search, reject cancel/confirm, repeated decision | API denies unauthorized access; queue/count reflect confirmed decisions |
| Admin assignment | Open workspace with one, zero or multiple active memberships | One loads its pending requests automatically; zero/multiple show an assignment message without loading society tabs |
| Admin navigation | Move between memberships, vehicle approvals and gates; open direct links | All use the same assigned society; no public society selector or URL override; Account remains accessible |
| Assignment failure | `/memberships/mine` fails, or returns a forbidden response after previously succeeding | Show retry/error and hide the society tabs rather than retaining cached cards |
| Staff society selection | Guard with one or several active assignments; manually alter the society URL | One is automatic; multiple show assigned societies only; unauthorized society IDs never load their gates |
| Gates | Admin creates gate; guard lists it in same society | Created gate can be selected; nonexistent activation toggle is not shown |
| Guard selection | Change society or gate after lookup | Old vehicle/result clears; gate from old society cannot remain selected |
| Movement | Approved vehicle/active owner; pending/rejected vehicle; wrong-society gate | Only eligible authorized movements succeed; error is visible |
| Movement conflict | Entry twice, exit twice | Backend rejects conflicting movement; UI does not invent a state |
| Ambiguous write | Lose connection during movement submission | No automatic retry; warning directs guard to inspect history |
| History | Resident own/other vehicle, staff access, empty data, type filter | Server authorization enforced; newest records first; honest empty/filter states |
| Concurrency | Two staff members decide/record at nearly the same time | Check backend outcome for conflicting writes; document any defect before release |
| Accessibility | Keyboard-only use, zoom, narrow phone, desktop | Labels, focus, readable content and usable navigation without horizontal scrolling |

For each endpoint, verify the relevant success and failure cases in Postman before calling it complete. If a check fails, record the request shape (without credentials), HTTP status and response, fix the responsible layer, and rerun it.

## Not yet verified

- Browser verification of the new admin/guard assignment flow and a completed cross-society denial check.
- Multi-user concurrent write behavior.
- Production hosting, current runtime/toolchain upgrade and security review.
- Automated component/end-to-end tests. High-value candidates are session/cache cleanup, dependent form reset, forbidden role routes and ambiguous movement failures.

## Development checks performed

- Strict TypeScript checking and Vite production compilation passed.
- Local Vite server returned HTTP 200 for the application entry point.
- Browser preview initially timed out; visual layouts and protected screens have not been verified in a live browser session.
- The user confirmed the updated `/memberships/mine` endpoint works before frontend integration.
- Direct local HTTP checks confirmed successful login and `/memberships/mine` responses for the supplied admin, guard and additional resident accounts. Each response contained only that account's memberships; the tested admin and guard each had one active assignment. The additional resident had one membership, none active.
- Postman CLI probes failed to connect to the local backend. The final direct cross-society checks also encountered connection refusal, so cross-society denial was not verified in this pass.
- No approval, rejection, gate creation, membership mutation, backend automated tests or automated UI tests were run during this assignment update.

## Backend work still needed for the full planned experience

- Authenticated profile and backend enforcement of one active society per admin. Staff society discovery now uses the user-verified `/memberships/mine` API.
- Current vehicle location in lookup/list DTOs.
- Admin gate listing and activation persistence, with disabled-gate movement checks.
- Society-aware, paginated history and explicit timestamp timezone semantics.
- Backend concurrency protection/idempotency where needed; UI button disabling cannot replace it.
