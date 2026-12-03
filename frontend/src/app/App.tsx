import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { Brand, Notice, PageHeading } from '../components/ui';
import { useAuth, type Role } from '../features/auth/AuthContext';
import { AuthPage } from '../features/auth/AuthPage';
import { MembershipApplicationPage, MembershipPage } from '../features/memberships/MembershipPage';
import { VehiclePage, VehicleRegistrationPage } from '../features/vehicles/VehiclePage';
import { ReviewPage } from '../features/admin/ReviewPage';
import { AdminWorkspace } from '../features/admin/AdminWorkspace';
import { GatePage } from '../features/gates/GatePage';
import { SocietyGatesPage } from '../features/gates/SocietyGatesPage';
import { GuardPage } from '../features/movements/GuardPage';
import { HistoryPage } from '../features/movements/HistoryPage';

function NavIcon({ name }: { name: 'membership' | 'vehicle' | 'gate' | 'history' }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (name) {
    case 'membership':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <circle cx="12" cy="9" r="2.5" />
          <path d="M8 16c.8-1.5 2.1-2.2 4-2.2s3.2.7 4 2.2" />
        </svg>
      );
    case 'vehicle':
      return (
        <svg {...common}>
          <path d="m5 11 1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11" />
          <path d="M3.5 11h17v7h-17zM6 18v2m12-2v2M4 14h2m12 0h2" />
        </svg>
      );
    case 'gate':
      return (
        <svg {...common}>
          <path d="M3 20h18M5 20V9a7 7 0 0 1 14 0v11M9 10v10m6-10v10M3 9h18" />
        </svg>
      );
    case 'history':
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
          <path d="M3 3v5h5m4-1v5l3 2" />
        </svg>
      );
  }
}

function Home() {
  const { session } = useAuth();
  return <Navigate to={session ? `/${session.role.toLowerCase()}` : '/login'} replace />;
}

function Workspace({ role }: { role: Role }) {
  const { session, logout } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  if (session.role !== role) return <Navigate to="/forbidden" replace />;
  const base = `/${role.toLowerCase()}`;
  const links =
    role === 'RESIDENT'
      ? [
          [base, 'My vehicles', 'vehicle'],
          [`${base}/memberships`, 'Memberships', 'membership'],
          [`${base}/gates`, 'Gates', 'gate'],
          [`${base}/history`, 'History', 'history'],
        ]
      : role === 'GUARD'
        ? [
            [base, 'Gate workspace', 'gate'],
            [`${base}/gates`, 'Gates', 'gate'],
            [`${base}/history`, 'History', 'history'],
          ]
        : [
            [base, 'Memberships', 'membership'],
            [`${base}/vehicles`, 'Vehicles', 'vehicle'],
            [`${base}/gates`, 'Gates', 'gate'],
            [`${base}/history`, 'History', 'history'],
          ];
  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <NavLink className="brand-link" to={base}>
          <Brand />
        </NavLink>
        <p className="sidebar-label">
          {role === 'ADMIN'
            ? 'Society administration'
            : role === 'GUARD'
              ? 'Security workspace'
              : 'Resident workspace'}
        </p>
        <nav aria-label="Main navigation">
          {links.map(([to, text, icon]) => (
            <NavLink key={to} to={to} end={to === base}>
              <span className="nav-icon" aria-hidden="true">
                <NavIcon name={icon as 'membership' | 'vehicle' | 'gate' | 'history'} />
              </span>
              {text}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to={`${base}/account`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
            </svg>
            Account
          </NavLink>
          <button onClick={logout}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m6-13 5 5-5 5m-7-5h12" />
            </svg>
            Sign out
          </button>
          <p>Safe journeys start here.</p>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="workspace-caption">Community access, made simple</span>
          <NavLink className="account-pill" to={`${base}/account`}>
            <span className="avatar small" aria-hidden="true">
              {role.charAt(0)}
            </span>
            {role.charAt(0) + role.slice(1).toLowerCase()}
          </NavLink>
        </header>
        <main id="main-content" className="main-content">
          <Outlet />
        </main>
        <footer className="page-footer">DwaarPal · Thoughtful access for your community</footer>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {links.map(([to, text, icon]) => (
          <NavLink key={to} to={to} end={to === base}>
            <span className="nav-icon" aria-hidden="true">
              <NavIcon name={icon as 'membership' | 'vehicle' | 'gate' | 'history'} />
            </span>
            {text}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function AccountPage() {
  const { session, logout } = useAuth();
  return (
    <>
      <PageHeading eyebrow="Your workspace" title="Account" />
      <section className="card form-card">
        <h2>{session!.role.charAt(0) + session!.role.slice(1).toLowerCase()} account</h2>
        <dl className="account-details">
          <dt>Account ID</dt>
          <dd>{session!.userId}</dd>
          <dt>Session expires</dt>
          <dd>
            {new Date(session!.expiresAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </dd>
        </dl>
        <Notice>
          Sessions last up to 15 minutes. Reloading the app requires signing in again. Profile
          editing is not available in the current API.
        </Notice>
        <button className="button secondary" onClick={logout}>
          Sign out
        </button>
      </section>
    </>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
      <Route path="/resident" element={<Workspace role="RESIDENT" />}>
        <Route index element={<VehiclePage />} />
        <Route path="memberships" element={<MembershipPage />} />
        <Route path="memberships/apply" element={<MembershipApplicationPage />} />
        <Route path="vehicles/new" element={<VehicleRegistrationPage />} />
        <Route path="gates" element={<SocietyGatesPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route path="/guard" element={<Workspace role="GUARD" />}>
        <Route index element={<GuardPage />} />
        <Route path="gates" element={<SocietyGatesPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route path="/admin" element={<Workspace role="ADMIN" />}>
        <Route element={<AdminWorkspace />}>
          <Route index element={<ReviewPage kind="memberships" />} />
          <Route path="vehicles" element={<ReviewPage kind="vehicles" />} />
          <Route path="gates" element={<GatePage />} />
          <Route path="history" element={<HistoryPage />} />
        </Route>
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route
        path="/forbidden"
        element={
          <main className="fatal">
            <h1>This workspace is unavailable for your role.</h1>
            <NavLink className="button" to="/">
              Go to my workspace
            </NavLink>
          </main>
        }
      />
      <Route
        path="*"
        element={
          <main className="fatal">
            <h1>Page not found</h1>
            <p>This address does not match a DwaarPal screen.</p>
            <NavLink className="button" to="/">
              Go home
            </NavLink>
          </main>
        }
      />
    </Routes>
  );
}
