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
    disconnectSocket();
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
