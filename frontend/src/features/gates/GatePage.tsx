import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { api } from '../../lib/api';
import { useAdminSociety } from '../admin/AdminWorkspace';
import { ErrorMessage, Notice, PageHeading } from '../../components/ui';

export type Gate = { id: number; name: string };

export function GatePage() {
  const membership = useAdminSociety();
  const society = String(membership.societyId);
  const create = useMutation({
    mutationFn: ({ name, societyId }: { name: string; societyId: string }) =>
      api<Gate>(`/societies/${societyId}/gates`, {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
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
      <Notice>
        The current backend supports gate creation. Listing gates for admins and switching gates on
        or off require backend changes and are not included in this screen yet.
      </Notice>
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
              Created “{create.data.name}” (gate #{create.data.id}). Guards can now select it.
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
