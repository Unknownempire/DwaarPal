import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { SocietySelect } from '../societies/SocietySelect';
import { myMemberships, type Membership } from './api';
import {
  Badge,
  ConfirmAction,
  EmptyState,
  ErrorMessage,
  PageHeading,
  QueryState,
} from '../../components/ui';

export function MembershipPage() {
  const { session } = useAuth();
  const cache = useQueryClient();
  const [leaving, setLeaving] = useState<number | null>(null);
  const query = useQuery({
    queryKey: ['memberships', session!.userId],
    queryFn: ({ signal }) => myMemberships(signal),
  });
  const leave = useMutation({
    mutationFn: (id: number) => api(`/memberships/${id}/leave`, { method: 'PATCH' }),
    onSuccess: async () => {
      setLeaving(null);
      await cache.invalidateQueries({ queryKey: ['memberships'] });
      await cache.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
  return (
    <>
      <PageHeading eyebrow="Your community" title="My memberships">
        <Link className="button" to="/resident/memberships/apply">
          +Join a society
        </Link>
      </PageHeading>
      <QueryState pending={query.isPending} error={query.error} retry={query.refetch} />
      <ErrorMessage error={leave.error} />
      {query.data?.length === 0 && (
        <EmptyState title="Find your community">
          Apply to join your society. Once approved, you can register your vehicles.
        </EmptyState>
      )}
      <div className="card-grid">
        {query.data?.map((membership) => (
          <article className="card" key={membership.id}>
            <div className="card-top">
              <span className="tile-icon" aria-hidden="true">
                <img
                  src={new URL('../../assets/memberships/building.png', import.meta.url).href}
                  alt=""
                  width={32}
                  height={32}
                />
              </span>
              <Badge value={membership.status} />
            </div>
            <h2>{membership.societyName}</h2>
            <p className="muted">
              {membership.flatNumber ? `Flat ${membership.flatNumber}` : 'No flat assigned'}
            </p>
            {membership.status === 'PENDING' && (
              <p>Your application is waiting for the society administrator’s review.</p>
            )}
            {membership.status === 'REJECTED' && (
              <p>Your application was declined. Contact your society administrator for help.</p>
            )}
            {membership.status === 'ACTIVE' && (
              <>
                {leaving === membership.id ? (
                  <ConfirmAction
                    title="Leave this society?"
                    description="Your vehicles will no longer be eligible for gate movements under this membership."
                    pending={leave.isPending}
                    onConfirm={() => leave.mutate(membership.id)}
                    onCancel={() => setLeaving(null)}
                  />
                ) : (
                  <button
                    className="text-button danger-text"
                    onClick={() => {
                      leave.reset();
                      setLeaving(membership.id);
                    }}
                  >
                    Leave society
                  </button>
                )}
              </>
            )}
          </article>
        ))}
      </div>
    </>
  );
}

export function MembershipApplicationPage() {
  const [society, setSociety] = useState('');
  const [building, setBuilding] = useState('');
  const [flat, setFlat] = useState('');
  const cache = useQueryClient();
  const buildings = useQuery({
    queryKey: ['buildings', society],
    queryFn: ({ signal }) =>
      api<{ id: number; name: string }[]>(`/societies/${society}/buildings`, { signal }),
    enabled: !!society,
  });
  const flats = useQuery({
    queryKey: ['flats', building],
    queryFn: ({ signal }) =>
      api<{ id: number; flatNumber: string }[]>(`/buildings/${building}/flats`, { signal }),
    enabled: !!building,
  });
  const apply = useMutation({
    mutationFn: () =>
      api<Membership>('/memberships', {
        method: 'POST',
        body: JSON.stringify({ societyId: Number(society), flatId: Number(flat) }),
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['memberships'] }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!apply.isPending) apply.mutate();
  }
  return (
    <>
      <PageHeading eyebrow="Make yourself at home" title="Join your society" />
      <div className="card form-card">
        {apply.isSuccess ? (
          <div className="success-panel" role="status">
            <span className="success-check">✓</span>
            <h2>Application submitted</h2>
            <p>Your society administrator will review your application.</p>
            <Link className="button" to="/resident/memberships">
              View memberships
            </Link>
          </div>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={apply.isPending}>
              <SocietySelect
                value={society}
                onChange={(value) => {
                  setSociety(value);
                  setBuilding('');
                  setFlat('');
                  apply.reset();
                }}
              />
              <label>
                Building / tower
                <select
                  required
                  value={building}
                  disabled={!society || buildings.isPending || buildings.isError}
                  onChange={(event) => {
                    setBuilding(event.target.value);
                    setFlat('');
                  }}
                >
                  <option value="">Select a building</option>
                  {buildings.data?.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              {society && (
                <>
                  <QueryState
                    pending={buildings.isPending}
                    error={buildings.error}
                    retry={buildings.refetch}
                  />
                  {buildings.data?.length === 0 && (
                    <p>No buildings are available. Please contact your society administrator.</p>
                  )}
                </>
              )}
              <label>
                Flat / unit
                <select
                  required
                  value={flat}
                  disabled={!building || flats.isPending || flats.isError}
                  onChange={(event) => setFlat(event.target.value)}
                >
                  <option value="">Select your flat</option>
                  {flats.data?.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.flatNumber}
                    </option>
                  ))}
                </select>
              </label>
              {building && (
                <>
                  <QueryState pending={flats.isPending} error={flats.error} retry={flats.refetch} />
                  {flats.data?.length === 0 && <p>No flats are available in this building.</p>}
                </>
              )}
              <ErrorMessage error={apply.error} />
              <button className="button full" disabled={!flat || apply.isPending}>
                {apply.isPending ? 'Submitting…' : 'Submit application'}
              </button>
              <p className="fine-print">
                Membership must be approved before you can register a vehicle.
              </p>
            </fieldset>
          </form>
        )}
      </div>
    </>
  );
}
