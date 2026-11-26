import { useQuery } from '@tanstack/react-query';
import { Outlet, useOutletContext } from 'react-router-dom';
import { EmptyState, QueryState } from '../../components/ui';
import { useAuth } from '../auth/AuthContext';
import { myMemberships, type Membership } from '../memberships/api';

// This route stays mounted while the admin moves between society tabs.
export function AdminWorkspace() {
  const { session } = useAuth();
  const memberships = useQuery({
    queryKey: ['memberships', session!.userId],
    queryFn: ({ signal }) => myMemberships(signal),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  if (memberships.isPending || memberships.isError) {
    return (
      <QueryState
        pending={memberships.isPending}
        error={memberships.error}
        retry={memberships.refetch}
      />
    );
  }

  const active = memberships.data.filter((membership) => membership.status === 'ACTIVE');
  if (active.length === 0) {
    return (
      <EmptyState title="No society assigned">
        Contact your administrator to arrange an active society assignment.
      </EmptyState>
    );
  }
  if (active.length !== 1) {
    return (
      <EmptyState title="Society assignment needs attention">
        Your account has more than one active society assignment. Contact your administrator to
        correct it before continuing.
      </EmptyState>
    );
  }

  const membership = active[0];
  return (
    <>
      <div className="managing-society">
        <span className="managing-society-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 21h18M5 21V5l7-2v18m0-14 7-2v18M8 7h1m-1 4h1m-1 4h1m7-8h1m-1 4h1m-1 4h1"
            />
          </svg>
        </span>
        <span className="managing-society-copy">
          <span className="managing-society-label">Managing</span>
          <strong>{membership.societyName}</strong>
        </span>
      </div>
      <Outlet key={membership.id} context={membership} />
    </>
  );
}

export function useAdminSociety() {
  return useOutletContext<Membership>();
}
