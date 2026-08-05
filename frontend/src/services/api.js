import axios from 'axios';
import { getAccessToken, getRefreshToken, setSession, clearSession } from './tokenStorage';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL });

// Plain client (no interceptors) used solely for the refresh call itself -
// routing it through `api` would recurse into the response interceptor
// below the moment a refresh attempt also came back 401.
const refreshClient = axios.create({ baseURL });

let sessionExpiredHandler = null;
/** AuthContext registers this once, so this module never imports React Router. */
export function onSessionExpired(handler) {
  sessionExpiredHandler = handler;
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Access tokens are short-lived by design (see backend JWT_EXPIRES_IN).
// Rather than surface that as a login prompt on every expiry, a single
// 401 transparently exchanges the refresh token for a new pair and
// replays the original request - concurrent 401s share one in-flight
// refresh instead of each firing their own.
let refreshInFlight = null;

async function performRefresh() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }
  const { data } = await refreshClient.post('/auth/refresh', { refreshToken });
  setSession({ accessToken: data.data.accessToken, refreshToken: data.data.refreshToken });
  return data.data.accessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    const isAuthEndpoint = config?.url?.includes('/auth/login') || config?.url?.includes('/auth/refresh');

    if (response?.status === 401 && !isAuthEndpoint && !config._retry) {
      config._retry = true;
      try {
        refreshInFlight = refreshInFlight || performRefresh();
        const newAccessToken = await refreshInFlight;
        refreshInFlight = null;
        config.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(config);
      } catch (refreshError) {
        refreshInFlight = null;
        clearSession();
        sessionExpiredHandler?.();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
