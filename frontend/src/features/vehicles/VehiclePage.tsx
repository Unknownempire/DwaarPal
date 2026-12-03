import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, params, registrationPath } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { myMemberships } from '../memberships/api';
import { myVehicles, type Vehicle } from './api';
import {
  Badge,
  EmptyState,
  ErrorMessage,
  Notice,
  PageHeading,
  QueryState,
} from '../../components/ui';

function VehicleIcon({ type }: { type: Vehicle['type'] }) {
  const images = {
    CAR: new URL('../../assets/vehicles/car.png', import.meta.url).href,
    BIKE: new URL('../../assets/vehicles/bicycle.png', import.meta.url).href,
    SCOOTER: new URL('../../assets/vehicles/scooter.png', import.meta.url).href,
  };
  if (type !== 'OTHER') {
    return <img src={images[type]} alt="" width={48} height={48} />;
  }
  const svgProps = {
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };


  return (
    <svg {...svgProps}>
      <path d="M6 42V28h31V11h13l9 15v16h-5m-12 0H23m-12 0H6" />
      <path d="M42 11v14h16M37 28v14m6-11h5M7 35h29m23 0h-4" />
      <circle cx="17" cy="44" r="6" />
      <circle cx="48" cy="44" r="6" />
    </svg>
  );
}

export function VehiclePage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState('');
  const vehicles = useQuery({
    queryKey: ['vehicles', session!.userId],
    queryFn: ({ signal }) => myVehicles(signal),
  });
  const memberships = useQuery({
    queryKey: ['memberships', session!.userId],
    queryFn: ({ signal }) => myMemberships(signal),
  });
  const visible = vehicles.data?.filter(
    (vehicle) => !filter || String(vehicle.membershipId) === filter,
  );
  return (
    <>
      <PageHeading eyebrow="Resident dashboard" title="Welcome home.">
        <Link className="button" to="/resident/vehicles/new">
          + Register vehicle
        </Link>
      </PageHeading>
      <div className="welcome-banner">
        <div>
          <p className="eyebrow">Your everyday, simplified</p>
          <h2>A place for every journey.</h2>
          <p>Manage your vehicles and keep track of their gate movements.</p>
        </div>
        <svg className="banner-art" viewBox="0 0 360 150" fill="none" aria-hidden="true">
          <path d="M8 116h344" stroke="#56736f" strokeWidth="2" />
          <path d="M21 119c7-13 18-13 25 0m-8-5c7-14 19-14 26 0m200 5c7-15 18-15 25 0m-7-6c7-14 19-14 26 0" fill="#397e78" />
          <path d="m57 60 46-40 45 40-8 9-37-32-38 32-8-9Z" fill="#c85a3d" />
          <path d="M70 60 103 31l33 29v55H70V60Z" fill="#efb18e" />
          <path d="M92 115V80h22v35" fill="#ba5738" />
          <path d="M121 70h12v16h-12z" fill="#14263a" />
          <path d="M127 70v16m-6-8h12" stroke="#f7e1c8" strokeWidth="2" />
          <circle cx="103" cy="57" r="8" fill="#17263a" />
          <path d="M103 49v16m-8-8h16" stroke="#f7e1c8" strokeWidth="2" />
          <path d="M171 35h32a5 5 0 0 1 5 5v66h-42V40a5 5 0 0 1 5-5Z" fill="#f7e7d7" />
          <path d="M182 31h10a4 4 0 0 1 4 4v5h-18v-5a4 4 0 0 1 4-4Z" fill="#d16a4b" />
          <path d="m180 67 5 5 10-11" stroke="#398b75" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M177 82h23m-23 8h23" stroke="#d0b6a2" strokeWidth="2" strokeLinecap="round" />
          <path d="M203 97h37" stroke="#d0b6a2" strokeWidth="2" />
          <path d="M132 110c4-12 12-18 25-18h34c10 0 18 7 22 18v9h-81v-9Z" fill="#c95c3c" />
          <path d="m151 94-8 15h46l-8-15" fill="#f4d4b7" />
          <path d="m155 97-5 10h16V97h-11Zm15 0v10h16l-5-10h-11Z" fill="#24485a" />
          <circle cx="151" cy="119" r="8" fill="#17263a" stroke="#d9c7b4" strokeWidth="3" />
          <circle cx="196" cy="119" r="8" fill="#17263a" stroke="#d9c7b4" strokeWidth="3" />
          <path d="M234 111c4-11 11-16 22-16h33c10 0 17 6 21 16v8h-76v-8Z" fill="#62aaa1" />
          <path d="m251 97-8 12h46l-8-12" fill="#f4d4b7" />
          <path d="m255 99-6 8h17V99h-11Zm15 0v8h16l-5-8h-11Z" fill="#24485a" />
          <circle cx="253" cy="119" r="8" fill="#17263a" stroke="#d9c7b4" strokeWidth="3" />
          <circle cx="297" cy="119" r="8" fill="#17263a" stroke="#d9c7b4" strokeWidth="3" />
          <path d="m314 45 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Zm-156 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Zm-15 49 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#f4b18f" />
          <path d="M330 52c10 6 13 15 10 26" stroke="#e89575" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div className="section-heading">
        <h2>My registered vehicles</h2>
        <Link to="/resident/memberships">Manage memberships</Link>
      </div>
      <QueryState
        pending={memberships.isPending}
        error={memberships.error}
        retry={memberships.refetch}
      />
      {memberships.data && (
        <label className="filter-label">
          Membership
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">All memberships</option>
            {memberships.data.map((membership) => (
              <option key={membership.id} value={membership.id}>
                {membership.societyName} · {membership.flatNumber || 'No flat'} ·{' '}
                {membership.status}
              </option>
            ))}
          </select>
        </label>
      )}
      <QueryState pending={vehicles.isPending} error={vehicles.error} retry={vehicles.refetch} />
      {visible?.length === 0 && (
        <EmptyState title="No vehicles here yet">
          Register a vehicle using an active membership. Your administrator will review it before
          gate access is available.
        </EmptyState>
      )}
      <div className="card-grid">
        {visible?.map((vehicle) => (
          <article className="card vehicle-card" key={vehicle.registrationNumber}>
            <div className="card-top">
              <span className="tile-icon" aria-hidden="true">
                <VehicleIcon type={vehicle.type} />
              </span>
              <Badge value={vehicle.status} />
            </div>
            <p className="eyebrow">{vehicle.type}</p>
            <h2>
              {vehicle.company} {vehicle.model}
            </h2>
            <p className="plate">{vehicle.registrationNumber}</p>
            <p className="muted">
              {memberships.data?.find(
                (membership) => membership.id === vehicle.membershipId
              )?.societyName ?? 'Society unavailable'}
            </p>
            <p className="muted">
              {vehicle.flatNumber ? `Flat ${vehicle.flatNumber}` : 'No flat assigned'} · Membership{' '}
              {vehicle.membershipStatus.toLowerCase()}
            </p>
            {vehicle.status === 'APPROVED' && (
              <Link
                className="text-link"
                to={`/resident/history?vehicle=${registrationPath(vehicle.registrationNumber)}`}
              >
                View movement history
              </Link>
            )}
          </article>
        ))}
      </div>
    </>
  );
}

export function VehicleRegistrationPage() {
  const { session } = useAuth();
  const cache = useQueryClient();
  const memberships = useQuery({
    queryKey: ['memberships', session!.userId],
    queryFn: ({ signal }) => myMemberships(signal),
  });
  const active = memberships.data?.filter((membership) => membership.status === 'ACTIVE') ?? [];
  const register = useMutation({
    mutationFn: (data: FormData) =>
      api<Vehicle>(`/vehicles?${params({ membershipId: String(data.get('membership')) })}`, {
        method: 'POST',
        body: JSON.stringify({
          registrationNumber: String(data.get('registrationNumber')).trim().toUpperCase(),
          type: data.get('type'),
          company: String(data.get('company')).trim(),
          model: String(data.get('model')).trim(),
        }),
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['vehicles'] }),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!register.isPending) register.mutate(new FormData(event.currentTarget));
  }
  return (
    <>
      <PageHeading eyebrow="Your garage" title="Register a vehicle" />
      <QueryState
        pending={memberships.isPending}
        error={memberships.error}
        retry={memberships.refetch}
      />
      {register.isSuccess ? (
        <div className="card success-panel" role="status">
          <span className="success-check">✓</span>
          <h2>Vehicle submitted for approval</h2>
          <p>{register.data.registrationNumber} is waiting for your administrator’s review.</p>
          <Link className="button" to="/resident">
            Back to my vehicles
          </Link>
        </div>
      ) : memberships.isSuccess && active.length === 0 ? (
        <Notice>
          You need an active membership to register a vehicle.{' '}
          <Link to="/resident/memberships">View your memberships</Link>.
        </Notice>
      ) : (
        active.length > 0 && (
          <form className="card form-card" onSubmit={submit}>
            <fieldset disabled={register.isPending}>
              <label>
                Society membership
                <select name="membership" required defaultValue="">
                  <option value="" disabled>
                    Select membership
                  </option>
                  {active.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.societyName} · {item.flatNumber || 'No flat'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Registration number
                <input
                  name="registrationNumber"
                  className="uppercase"
                  placeholder="MH12DE4590"
                  required
                  pattern=".*\S.*"
                  maxLength={30}
                />
              </label>
              <label>
                Vehicle type
                <select name="type" required defaultValue="CAR">
                  {['CAR', 'BIKE', 'SCOOTER', 'OTHER'].map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </label>
              <div className="form-row">
                <label>
                  Manufacturer
                  <input
                    name="company"
                    required
                    pattern=".*\S.*"
                    maxLength={100}
                    placeholder="e.g. Mahindra"
                  />
                </label>
                <label>
                  Model
                  <input
                    name="model"
                    required
                    pattern=".*\S.*"
                    maxLength={100}
                    placeholder="e.g. XUV700"
                  />
                </label>
              </div>
              <ErrorMessage error={register.error} />
              <button className="button full" disabled={register.isPending}>
                {register.isPending ? 'Submitting…' : 'Submit for approval'}
              </button>
              <p className="fine-print">Gate access becomes available after approval.</p>
            </fieldset>
          </form>
        )
      )}
    </>
  );
}
