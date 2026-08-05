import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import * as authService from '../services/authService';
import { getStoredUser, setSession, clearSession, getAccessToken } from '../services/tokenStorage';
import { onSessionExpired } from '../services/api';
import { connectSocket, disconnectSocket } from '../sockets/socketClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(async () => {
    try {
      if (getAccessToken()) {
        await authService.logout();
      }
    } catch {
      // Best-effort - the client-side session is cleared regardless.
    }
    clearSession();

    // TODO(STUDENT): Disconnect the socket here too (call
    // `disconnectSocket()`, already imported at the top of this file).
    // Why this matters: connectSocket()'s singleton guard is
    // `if (socket?.connected) return socket;` (see
    // sockets/socketClient.js) - if the old socket is never disconnected
    // on logout, the NEXT login's connectSocket() call finds it still
    // connected and just returns that same, still-authenticated-as-the-
    // previous-user socket instead of creating a fresh one.
    // Pattern to follow: the onSessionExpired handler a few lines below
    // in this same file already calls disconnectSocket() alongside
    // clearSession() - do the same thing here.
    // Test it: log in as the Requester, log out (without this fix), then
    // log in as the Agent in the same browser tab - open a ticket the
    // Agent shouldn't have access to and confirm you do NOT still receive
    // the Requester's chat/notification events. With the bug present, the
    // stale socket connection can keep delivering the previous user's
    // real-time events until a full page refresh.

    setUser(null);
  }, []);

  useEffect(() => {
    // If a refresh attempt ever fails (refresh token expired/revoked), the
    // axios interceptor calls this so the whole app falls back to the
    // logged-out state instead of silently failing requests forever.
    onSessionExpired(() => {
      clearSession();
      disconnectSocket();
      setUser(null);
    });

    if (getAccessToken() && getStoredUser()) {
      connectSocket();
    }
    setInitializing(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const { accessToken, refreshToken, user: loggedInUser } = await authService.login(email, password);
    setSession({ accessToken, refreshToken, user: loggedInUser });
    setUser(loggedInUser);
    connectSocket();
    return loggedInUser;
  }, []);

  const value = useMemo(
    () => ({ user, initializing, login, logout, isAuthenticated: Boolean(user) }),
    [user, initializing, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
