import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { QueryState } from '../../components/ui';

export type Society = { id: number; name: string; city: string; state: string };

export function SocietySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const query = useQuery({
    queryKey: ['societies'],
    queryFn: ({ signal }) => api<Society[]>('/societies', { signal }),
    staleTime: 300_000,
  });
  return (
    <div className="society-select">
      <label>
        Society
        <select required value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Select a society</option>
          {query.data?.map((society) => (
            <option key={society.id} value={society.id}>
              {society.name} · {society.city}
            </option>
          ))}
        </select>
      </label>
      <QueryState pending={query.isPending} error={query.error} retry={query.refetch} />
    </div>
  );
}
