import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { api } from '../../lib/api';
import { useAdminSociety } from '../admin/AdminWorkspace';
import { ErrorMessage, PageHeading } from '../../components/ui';
import type { Gate } from './api';
import { GateList } from './SocietyGatesPage';

export function GatePage() {
  const membership = useAdminSociety();
  const society = String(membership.societyId);
  const cache = useQueryClient();
  const create = useMutation({
    mutationFn: ({ name, societyId }: { name: string; societyId: string }) =>
      api<Gate>(`/societies/${societyId}/gates`, {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['gates'] }),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending) return;
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    create.mutate({ name, societyId: society });
  }
  return (
    <>
      <PageHeading eyebrow="Society administration" title="Gate management" />
      <GateList societyId={society} />
      <form className="card form-card" onSubmit={submit}>
        <h2>Add a gate</h2>
        <fieldset disabled={create.isPending}>
          <p className="muted">This gate will be created for {membership.societyName}.</p>
          <label>
            Gate name
            <input
              name="name"
              required
              pattern=".*\S.*"
              maxLength={100}
              placeholder="e.g. Main Gate 1"
              disabled={create.isPending}
              onChange={() => create.reset()}
            />
          </label>
          <ErrorMessage error={create.error} />
          {create.isSuccess && (
            <p className="message success" role="status">
              Created “{create.data.name}” (gate). Guards can now select it.
            </p>
          )}
          <button className="button" disabled={!society || create.isPending || create.isSuccess}>
            {create.isPending ? 'Creating…' : 'Add gate'}
          </button>
        </fieldset>
      </form>
    </>
  );
}
