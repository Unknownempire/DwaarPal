import { api, registrationPath } from '../../lib/api';

export type Vehicle = {
  registrationNumber: string;
  type: 'CAR' | 'BIKE' | 'SCOOTER' | 'OTHER';
  company: string;
  model: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'INACTIVE';
  ownerName: string;
  flatNumber: string | null;
  membershipId: number;
  membershipStatus: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE';
};
export const myVehicles = (signal?: AbortSignal) =>
  api<Vehicle[]>('/vehicles/my-vehicles', { signal });
export const getVehicle = (registration: string, signal?: AbortSignal) =>
  api<Vehicle>(`/vehicles/${registrationPath(registration)}`, { signal });
