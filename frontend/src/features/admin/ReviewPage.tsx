import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, params, registrationPath } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import type { Membership } from '../memberships/api';
import type { Vehicle } from '../vehicles/api';
import { useAdminSociety } from './AdminWorkspace';
import {
  Badge,
  ConfirmAction,
  EmptyState,
  ErrorMessage,
  PageHeading,
  QueryState,
} from '../../components/ui';

export function ReviewPage({ kind }: { kind: 'memberships' | 'vehicles' }) {
  const membership = useAdminSociety();
  const society = String(membership.societyId);
  return (
    <>
      <PageHeading
        eyebrow="Society administration"
        title={kind === 'memberships' ? 'Membership review' : 'Vehicle approvals'}
      />
      <ReviewList key={`${kind}-${society}`} kind={kind} society={society} />
    </>
  );
}

function ReviewList({ kind, society }: { kind: 'memberships' | 'vehicles'; society: string }) {
  const { session } = useAuth();
  const cache = useQueryClient();
  const [confirmation, setConfirmation] = useState<{ id: number | string; name: string } | null>(
    null,
  );
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('');
  const query = useQuery<(Membership | Vehicle)[]>({
    queryKey: ['reviews', session!.userId, kind, society],
    queryFn: ({ signal }) =>
      kind === 'memberships'
        ? api<Membership[]>(`/memberships/pending?${params({ societyId: society })}`, { signal })
        : api<Vehicle[]>(`/vehicles/pending?${params({ societyId: society })}`, { signal }),
  });
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: number | string; approve: boolean }) =>
      kind === 'memberships'
        ? api(
            `/memberships/${id}/decision?${params({ decision: approve ? 'ACTIVE' : 'REJECTED' })}`,
            { method: 'PATCH' },
          )
        : api(
            `/vehicles/${registrationPath(String(id))}/status?${params({ societyId: society, updateStatus: approve ? 'APPROVED' : 'REJECTED' })}`,
            { method: 'PATCH' },
          ),
    onSuccess: async (_data, variables) => {
      setConfirmation(null);
      setMessage(variables.approve ? 'Approved successfully.' : 'Rejected successfully.');
      await cache.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
  const visible = query.data?.filter((item) =>
    JSON.stringify(item).toLowerCase().includes(filter.toLowerCase()),
  );
  // A failed authorization refresh must not leave cached applicant cards visible.
  if (query.isPending || query.isError) {
    return <QueryState pending={query.isPending} error={query.error} retry={query.refetch} />;
  }
  return (
    <>
      <div className="section-heading">
        <h2>Pending requests {query.data && <span className="count">{query.data.length}</span>}</h2>
        <button
          className="button secondary"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          Refresh
        </button>
      </div>
      <label className="search-field">
        Search requests
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Search name, flat or registration"
        />
      </label>
      <QueryState pending={query.isPending} error={query.error} retry={query.refetch} />
      <ErrorMessage error={decide.error} />
      {message && (
        <p className="message success" role="status">
          {message}
        </p>
      )}
      {visible?.length === 0 && (
        <EmptyState title={query.data?.length ? 'No matching requests' : 'All caught up'}>
          {query.data?.length
            ? 'Try another search.'
            : 'There are no pending requests for this society.'}
        </EmptyState>
      )}
      <div className="card-grid">
        {visible?.map((item) => {
          const member = 'userName' in item;
          const id = member ? item.id : item.registrationNumber;
          const name = member ? item.userName : item.ownerName;
          return (
            <article className="card" key={id}>
              <div className="card-top">
                <span className="avatar" aria-hidden="true">
                  {name?.charAt(0) || '?'}
                </span>
                <Badge value="PENDING" />
              </div>
              <h2>{name}</h2>
              <p className="muted">
                {item.flatNumber ? `Flat ${item.flatNumber}` : 'No flat assigned'}
              </p>
              {!member && (
                <>
                  <p className="plate">{item.registrationNumber}</p>
                  <p>
                    {item.company} {item.model} · {item.type}
                  </p>
                </>
              )}
              {confirmation && confirmation.id === id ? (
                <ConfirmAction
                  title={`Reject ${confirmation.name}?`}
                  description="This will reject the pending request."
                  pending={decide.isPending}
                  onConfirm={() => decide.mutate({ id, approve: false })}
                  onCancel={() => setConfirmation(null)}
                />
              ) : (
                <div className="actions">
                  <button
                    className="button approve"
                    disabled={decide.isPending}
                    onClick={() => {
                      setMessage('');
                      decide.mutate({ id, approve: true });
                    }}
                  >
                    Approve
                  </button>
                  <button
                    className="button secondary danger-text"
                    disabled={decide.isPending}
                    onClick={() => {
                      decide.reset();
                      setConfirmation({ id, name });
                    }}
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
