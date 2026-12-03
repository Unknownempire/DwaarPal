import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Badge, EmptyState, PageHeading, QueryState } from '../../components/ui';
import { useAuth } from '../auth/AuthContext';
import { myMemberships } from '../memberships/api';
import { societyGates } from './api';

const gateIcon = new URL('../../assets/gate-barrier.svg', import.meta.url).href;

export function GateList({ societyId }: { societyId: string }) {
  const { session } = useAuth();
  const gates = useQuery({
    queryKey: ['gates', session!.userId, societyId],
    queryFn: ({ signal }) => societyGates(societyId, signal),
  });

  return (
    <section aria-label="Society gates">
      <div className="section-heading"><h2>Gates</h2></div>
      <QueryState pending={gates.isPending} error={gates.error} retry={gates.refetch} />
      {gates.isSuccess && (gates.data.length === 0 ? (
        <EmptyState title="No gates yet">No gates have been added to this society.</EmptyState>
      ) : (
        <div className="card-grid gates-grid">
          {gates.data.map((gate) => (
            <article className="card gate-card" key={gate.id}>
              <span className="gate-card-icon" aria-hidden="true">
                <img src={gateIcon} alt="" width={40} height={40} />
              </span>
              <h3>{gate.name}</h3>
              <Badge value={gate.active ? 'ACTIVE' : 'INACTIVE'} />
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}

export function SocietyGatesPage() {
  const { session } = useAuth();
  const [search, setSearch] = useSearchParams();
  const memberships = useQuery({
    queryKey: ['memberships', session!.userId],
    queryFn: ({ signal }) => myMemberships(signal),
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const active = memberships.data?.filter((membership) => membership.status === 'ACTIVE') ?? [];
  const selected = active.find((membership) => String(membership.societyId) === search.get('society'))
    ?? active[0];
  const societyId = selected ? String(selected.societyId) : '';
  const gates = useQuery({
    queryKey: ['gates', session!.userId, societyId],
    queryFn: ({ signal }) => societyGates(societyId, signal),
    enabled: !!selected,
  });
  const societies = active.filter((membership, index) =>
    active.findIndex((other) => other.societyId === membership.societyId) === index,
  );

  return (
    <>
      <PageHeading eyebrow="Your community" title="Society gates" />
      <QueryState pending={memberships.isPending} error={memberships.error} retry={memberships.refetch} />
      {memberships.isSuccess && (active.length === 0 ? (
        <EmptyState title="No active society membership">
          You need an active society membership to view its gates.
        </EmptyState>
      ) : (
        <>
          <article className="card gates-community-card">
            <div className="gates-community-identity">
              <span className="gates-community-icon" aria-hidden="true">
                <img
                  src={new URL('../../assets/memberships/building.png', import.meta.url).href}
                  alt=""
                  width={56}
                  height={56}
                />
              </span>
              {selected && (
                <div className="gates-community-copy">
                  <p className="eyebrow">Your community</p>
                  <h2>{selected.societyName}</h2>
                  <p className="muted">
                    {selected.flatNumber ? `Flat ${selected.flatNumber}` : 'No flat assigned'}
                  </p>
                </div>
              )}
            </div>
            <div className="gates-community-details">
              {selected && <Badge value={selected.status} />}
              <div className="gates-community-actions">
                {gates.isSuccess && (
                  <span className="gates-community-count">
                    <img src={gateIcon} alt="" width={20} height={20} />
                    {gates.data.length} {gates.data.length === 1 ? 'Gate' : 'Gates'}
                  </span>
                )}
                {societies.length > 1 ? (
                  <details className="gates-society-switch" onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.currentTarget.open = false;
                      event.currentTarget.querySelector('summary')?.focus();
                    }
                  }}>
                    <summary>Switch society</summary>
                    <ul aria-label="Your societies">
                      {societies.map((membership) => (
                        <li key={membership.societyId}>
                          <button type="button"
                            aria-current={membership.societyId === selected?.societyId ? 'true' : undefined}
                            onClick={(event) => {
                              setSearch({ society: String(membership.societyId) });
                              event.currentTarget.closest('details')!.open = false;
                              event.currentTarget.closest('details')!.querySelector('summary')?.focus();
                            }}>
                            {membership.societyName}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : (
                  <button type="button" className="gates-switch-disabled" disabled title="You have one active society">
                    Switch society
                  </button>
                )}
              </div>
            </div>
          </article>
          {selected && <GateList key={selected.societyId} societyId={String(selected.societyId)} />}
        </>
      ))}
    </>
  );
}
