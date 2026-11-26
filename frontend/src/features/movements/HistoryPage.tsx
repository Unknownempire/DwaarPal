import { useState } from 'react';
import { NumberPlate } from '../../components/NumberPlate';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { myVehicles } from '../vehicles/api';
import { staffHistory, vehicleHistory, serverTime, type Movement } from './api';
import { Badge, EmptyState, Notice, PageHeading, QueryState } from '../../components/ui';

export function MovementList({ movements }: { movements: Movement[] }) {
  return (
    <div className="movement-list">
      {movements.map((movement) => (
        <article className="movement-row" key={movement.id}>
          <span className={`movement-symbol ${movement.type.toLowerCase()}`} aria-hidden="true">
            {movement.type === 'ENTRY' ? '↗' : '↙'}
          </span>
          <div className="movement-info">
            <div>
              <Badge value={movement.type} />
              <NumberPlate registration={movement.registrationNumber} compact />
            </div>
            <p>{movement.gateName}</p>
          </div>
          <time dateTime={movement.timestamp}>{serverTime(movement.timestamp)}</time>
        </article>
      ))}
    </div>
  );
}

export function HistoryPage() {
  const { session } = useAuth();
  const resident = session!.role === 'RESIDENT';
  const [search, setSearch] = useSearchParams();
  const [plateSearch, setPlateSearch] = useState('');
  const registration = search.get('vehicle') || '';
  const filter = search.get('type') || 'ALL';
  const vehicles = useQuery({
    queryKey: ['vehicles', session!.userId],
    queryFn: ({ signal }) => myVehicles(signal),
    enabled: resident,
  });
  // Only approved vehicles should be shown for history selection.
  const approvedVehicles = vehicles.data?.filter((vehicle) => vehicle.status === 'APPROVED') ?? [];
  const history = useQuery({
    queryKey: ['history', session!.userId, resident ? registration : 'all'],
    queryFn: ({ signal }) =>
      resident ? vehicleHistory(registration, signal) : staffHistory(signal),
    enabled: !resident || !!registration,
  });
  const rows = history.data
    ?.filter(
      (row) =>
        (filter === 'ALL' || row.type === filter) &&
        row.registrationNumber.toLowerCase().includes(plateSearch.trim().toLowerCase()),
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id - a.id);
  function update(key: string, value: string) {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearch(next);
  }
  return (
    <>
      <PageHeading eyebrow="Every journey, recorded" title="Movement history">
        <button
          className="button secondary"
          disabled={history.isFetching || (resident && !registration)}
          onClick={() => void history.refetch()}
        >
          Refresh
        </button>
      </PageHeading>
      {!resident && (
        <Notice>
          This feed includes all societies where you have an active staff membership. The current
          API does not identify the society on each record.
        </Notice>
      )}
      {resident && (
        <>
          <label className="filter-label">
            Vehicle
            <select
              value={registration}
              onChange={(event) => update('vehicle', event.target.value)}
            >
              <option value="">Select a vehicle</option>
              {approvedVehicles.map((vehicle) => (
                <option key={vehicle.registrationNumber} value={vehicle.registrationNumber}>
                  {vehicle.registrationNumber} · {vehicle.model}
                </option>
              ))}
            </select>
          </label>
          <QueryState
            pending={vehicles.isPending}
            error={vehicles.error}
            retry={vehicles.refetch}
          />
        </>
      )}
      <div className="history-toolbar">
        <div className="segmented" role="group" aria-label="Movement type">
          {['ALL', 'ENTRY', 'EXIT'].map((type) => (
            <button
              key={type}
              aria-pressed={filter === type}
              className={filter === type ? 'selected' : ''}
              onClick={() => update('type', type)}
            >
              {type === 'ALL' ? 'All' : type === 'ENTRY' ? 'Entries' : 'Exits'}
            </button>
          ))}
        </div>
        <label className="history-search">
          Search plate number
          <input
            type="search"
            value={plateSearch}
            onChange={(event) => setPlateSearch(event.target.value)}
            placeholder="e.g. MH12AB1234"
          />
        </label>
      </div>
      {resident && !registration ? (
        <EmptyState
          title="Choose a vehicle"
          icon={
            <img
              src={new URL('../../assets/vehicles/car.png', import.meta.url).href}
              alt=""
              width="52"
              height="52"
            />
          }
        >
          Select a vehicle to see its entry and exit records.
        </EmptyState>
      ) : (
        <>
          <QueryState pending={history.isPending} error={history.error} retry={history.refetch} />
          {rows?.length === 0 && (
            <EmptyState title="No movements found">
              Recorded entries and exits will appear here.
            </EmptyState>
          )}
          {rows && <MovementList movements={rows} />}
        </>
      )}
      <p className="fine-print">
        The current API returns the complete history. Entry/exit filters apply to the loaded
        records.
      </p>
    </>
  );
}
