import { api, params } from '../../lib/api';

export type Gate = { id: number; name: string; active: boolean };

export const societyGates = (societyId: string, signal?: AbortSignal) =>
  api<Gate[]>(`/gates?${params({ societyId })}`, { signal });
