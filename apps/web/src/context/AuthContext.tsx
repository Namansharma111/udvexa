import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@udvexa/shared';
import { renewSession, setAccessToken, setSessionEndHandler, statusOf } from '@/api/client';
import { authService } from '@/services/auth';

interface Auth {
  user: User | null;
  /** True while we check whether a returning visitor is still logged in. */
  checking: boolean;
  begin: (session: { user: User; accessToken: string }) => void;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
}
const Context = createContext<Auth | null>(null);
export const useAuth = () => use(Context)!;

// Only records that a session may exist, so first-time visitors skip a pointless check. Holds no secret.
const HINT = 'udvexa_session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => localStorage.getItem(HINT) === '1');

  const clear = useCallback(() => {
    localStorage.removeItem(HINT);
    setAccessToken('');
    setUser(null);
    queryClient.removeQueries({ queryKey: ['admin'] });
    queryClient.removeQueries({ queryKey: ['me'] });
  }, [queryClient]);

  useEffect(() => {
    setSessionEndHandler(clear);
    if (localStorage.getItem(HINT) !== '1') return;
    renewSession().then(setUser).catch((e) => { if (statusOf(e) === 401) clear(); }).finally(() => setChecking(false));
  }, [clear]);

  const value = useMemo<Auth>(() => ({
    user, checking, setUser,
    begin: (session) => {
      localStorage.setItem(HINT, '1');
      setAccessToken(session.accessToken);
      setUser(session.user);
    },
    logout: async () => {
      await authService.logout();
      clear();
    },
  }), [user, checking, clear]);

  return <Context value={value}>{children}</Context>;
}
