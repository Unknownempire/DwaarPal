import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setApiSession } from '../../lib/api';

export type Role = 'RESIDENT' | 'GUARD' | 'ADMIN';
type Session = { userId: string; role: Role; expiresAt: number };
type LoginResponse = { accessToken: string; tokenType: string; expiresIn: number };
type Auth = {
  session: Session | null;
  reason: string;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
};
const AuthContext = createContext<Auth | null>(null);

function readSession(response: LoginResponse): Session {
  const encoded = response.accessToken.split('.')[1];
  const base64 = encoded.replaceAll('-', '+').replaceAll('_', '/');
  const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as {
    sub: string;
    exp: number;
    authorities: string[];
  };
  const role = (['RESIDENT', 'GUARD', 'ADMIN'] as const).find((value) =>
    claims.authorities?.includes(`ROLE_${value}`),
  );
  if (!role || !claims.sub || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now()) {
    throw new Error('The server returned an unsupported or expired session.');
  }
  // Decoding selects navigation only; the server verifies the JWT and permissions.
  return { userId: claims.sub, role, expiresAt: claims.exp * 1000 };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [reason, setReason] = useState('');
  const cache = useQueryClient();
  const endSession = useCallback(
    (message = '') => {
      setApiSession(null, null);
      void cache.cancelQueries();
      cache.clear();
      setSession(null);
      setReason(message);
    },
    [cache],
  );

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(
      () => endSession('Your session expired. Please sign in again.'),
      Math.max(0, session.expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [session, endSession]);

  async function login(phone: string, password: string) {
    const response = await api<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone: phone.trim(), password }),
    });
    const nextSession = readSession(response);
    cache.clear();
    setApiSession(response.accessToken, () =>
      endSession('Your session is no longer valid. Please sign in again.'),
    );
    setReason('');
    setSession(nextSession);
  }

  return (
    <AuthContext.Provider value={{ session, reason, login, logout: () => endSession() }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
