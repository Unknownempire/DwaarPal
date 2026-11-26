import { api, registrationPath } from '../../lib/api';

export type Movement = {
  id: number;
  registrationNumber: string;
  gateName: string;
  type: 'ENTRY' | 'EXIT';
  timestamp: string;
  currentLocation: 'UNKNOWN' | 'INSIDE' | 'OUTSIDE';
};

export const vehicleHistory = (registration: string, signal?: AbortSignal) =>
  api<Movement[]>(`/entry-exit/vehicles/${registrationPath(registration)}/history`, { signal });
export const staffHistory = (signal?: AbortSignal) =>
  api<Movement[]>('/entry-exit/history', { signal });

// LocalDateTime has no offset. Display the server's wall-clock time without inventing a timezone.
export function serverTime(value: string) {
  const [date, time] = value.split('T');
  return time ? `${date} · ${time.slice(0, 5)}` : value;
}
