/**
 * Single source of truth for where auth tokens live on the client
 * (localStorage). Kept as its own tiny module so api.js and AuthContext
 * never duplicate the key names or reach into localStorage directly.
 */
const ACCESS_TOKEN_KEY = 'ticketdesk_access_token';
const REFRESH_TOKEN_KEY = 'ticketdesk_refresh_token';
const USER_KEY = 'ticketdesk_user';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setSession({ accessToken, refreshToken, user }) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
