import { NumberPlate } from '../../components/NumberPlate';
import { useState, type FormEvent } from 'react';
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiError, params, registrationPath } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { getVehicle } from '../vehicles/api';
import { myMemberships, type Membership } from '../memberships/api';
import { societyGates } from '../gates/api';
import { serverTime, staffHistory, type Movement } from './api';
import { MovementList } from './HistoryPage';
import {
  Badge,
  EmptyState,
  ErrorMessage,
  Notice,
  PageHeading,
  QueryState,
} from '../../components/ui';

export function GuardPage() {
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
  return <AssignedGuardPage memberships={active} />;
}

function AssignedGuardPage({ memberships }: { memberships: Membership[] }) {
  const [search, setSearch] = useSearchParams();
  const requestedSociety = search.get('society');
  const selectedMembership =
    memberships.find((membership) => String(membership.societyId) === requestedSociety) ??
    (memberships.length === 1 ? memberships[0] : undefined);
  const society = selectedMembership ? String(selectedMembership.societyId) : '';
  const gate = search.get('gate') || '';
  const registration = search.get('vehicle') || '';
  const { session } = useAuth();
  const recording = useIsMutating({ mutationKey: ['record-movement', session!.userId] }) > 0;
  const gates = useQuery({
    queryKey: ['gates', session!.userId, society],
    queryFn: ({ signal }) => societyGates(society, signal),
    enabled: !!society,
  });
  const availableGates = gates.isError ? [] : (gates.data ?? []).filter((item) => item.active);
  const recent = useQuery({
    queryKey: ['history', session!.userId, 'all'],
    queryFn: ({ signal }) => staffHistory(signal),
  });
  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const vehicle = String(new FormData(event.currentTarget).get('registration'))
      .trim()
      .toUpperCase();
    if (vehicle) setSearch({ society, gate, vehicle });
  }
  return (
    <>
      <PageHeading eyebrow="Security workspace" title="Keep your gate moving." />
      <fieldset disabled={recording}>
        <div className="guard-context card">
          {memberships.length === 1 ? (
            <div>
              <p className="eyebrow">Assigned society</p>
              <strong>{selectedMembership!.societyName}</strong>
            </div>
          ) : (
            <label>
              Assigned society
              <select
                required
                value={society}
                onChange={(event) =>
                  setSearch(event.target.value ? { society: event.target.value } : {})
                }
              >
                <option value="">Select an assigned society</option>
                {memberships.map((membership) => (
                  <option key={membership.id} value={membership.societyId}>
                    {membership.societyName}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Working gate
            <select
              required
              value={gate}
              disabled={!society || gates.isPending || gates.isError}
              onChange={(event) => setSearch({ society, gate: event.target.value })}
            >
              <option value="">Select your gate</option>
              {availableGates.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {society && (
          <>
            <QueryState pending={gates.isPending} error={gates.error} retry={gates.refetch} />
            {gates.isSuccess && availableGates.length === 0 && (
              <Notice>No active gates are available. Contact your administrator.</Notice>
            )}
          </>
        )}
        <form className="lookup-form" onSubmit={lookup}>
          <label>
            Look up a vehicle
            <input
              key={registration}
              name="registration"
              className="uppercase"
              defaultValue={registration}
              required
              pattern=".*\S.*"
              placeholder="Enter registration number, e.g. MH12DE4590"
              maxLength={30}
            />
          </label>
          <button
            className="button"
            disabled={!gate || !availableGates.some((item) => String(item.id) === gate)}
          >
            Look up vehicle
          </button>
        </form>
      </fieldset>
      {registration && gate && availableGates.some((item) => String(item.id) === gate) && (
        <VehicleMovement
          key={`${society}-${gate}-${registration}`}
          registration={registration}
          gate={gate}
          gateName={availableGates.find((item) => String(item.id) === gate)!.name}
          nextHref={`/guard?${params({ society, gate })}`}
        />
      )}
      <div className="section-heading">
        <h2>Recent movements</h2>
        <Link to="/guard/history">View all history</Link>
      </div>
      <p className="muted">All your authorized societies · Server local time</p>
      <QueryState pending={recent.isPending} error={recent.error} retry={recent.refetch} />
      {recent.data && (
        <MovementList
          movements={[...recent.data]
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id - a.id)
            .slice(0, 5)}
        />
      )}
    </>
  );
}

function VehicleMovement({
  registration,
  gate,
  gateName,
  nextHref,
}: {
  registration: string;
  gate: string;
  gateName: string;
  nextHref: string;
}) {
  const { session } = useAuth();
  const cache = useQueryClient();
  const [uncertain, setUncertain] = useState(false);
  const vehicle = useQuery({
    queryKey: ['vehicle', session!.userId, registration],
    queryFn: ({ signal }) => getVehicle(registration, signal),
    staleTime: 0,
  });
  const movement = useMutation({
    mutationKey: ['record-movement', session!.userId],
    mutationFn: (type: 'ENTRY' | 'EXIT') =>
      api<Movement>(
        `/vehicles/${registrationPath(registration)}/entry-exit?${params({ gateId: gate, entryExitType: type })}`,
        { method: 'POST' },
      ),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['history'] });
      await cache.invalidateQueries({ queryKey: ['vehicle'] });
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 0 || error.status >= 500))
        setUncertain(true);
    },
  });
  const eligible =
    vehicle.data?.status === 'APPROVED' && vehicle.data.membershipStatus === 'ACTIVE';
  return (
    <section className="card vehicle-result">
      <QueryState pending={vehicle.isPending} error={vehicle.error} retry={vehicle.refetch} />
      {vehicle.data && (
        <>
          <div className="card-top">
            <p className="eyebrow">Vehicle details</p>
            <Badge value={vehicle.data.status} />
          </div>
          <h2 className="plate-heading"><NumberPlate registration={vehicle.data.registrationNumber} /></h2>
          <p>
            {vehicle.data.company} {vehicle.data.model} · {vehicle.data.ownerName}
          </p>
          <p className="muted">
            {vehicle.data.flatNumber ? `Flat ${vehicle.data.flatNumber}` : 'No flat assigned'} ·
            Working gate: {gateName}
          </p>
          {movement.isSuccess ? (
            <div className="message success" role="status">
              <h3>{movement.data.type === 'ENTRY' ? 'Entry' : 'Exit'} recorded</h3>
              <p>
                {movement.data.gateName} · {serverTime(movement.data.timestamp)}
              </p>
              <Badge value={movement.data.currentLocation} />
              <p>Location confirmed at the time of this movement.</p>
              <Link className="button secondary" to={nextHref}>
                Look up next vehicle
              </Link>
            </div>
          ) : (
            <>
              <Notice>
                Current location is not supplied by vehicle lookup yet. The backend checks the
                actual location and gate’s society when recording a movement.
              </Notice>
              {!eligible && (
                <p className="message error">
                  Movement requires an approved vehicle and active owner membership.
                </p>
              )}
              <ErrorMessage error={movement.error} />
              {uncertain ? (
                <p className="message error" role="alert">
                  The outcome is uncertain. Check{' '}
                  <Link to={`/guard/history`}>movement history</Link> before submitting another
                  movement. This request has not been retried.
                </p>
              ) : (
                <div className="actions">
                  <button
                    className="button approve"
                    disabled={!eligible || movement.isPending}
                    onClick={() => movement.mutate('ENTRY')}
                  >
                    {movement.isPending ? 'Recording…' : 'Record entry'}
                  </button>
                  <button
                    className="button secondary"
                    disabled={!eligible || movement.isPending}
                    onClick={() => movement.mutate('EXIT')}
                  >
                    Record exit
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
