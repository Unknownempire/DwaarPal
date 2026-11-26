import { api } from '../../lib/api';

export type Membership = {
  id: number;
  userId: number;
  userName: string;
  societyId: number;
  societyName: string;
  flatId: number | null;
  flatNumber: string | null;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE';
  appliedAt: string;
  reviewedAt: string | null;
};

export const myMemberships = (signal?: AbortSignal) =>
  api<Membership[]>('/memberships/mine', { signal });
