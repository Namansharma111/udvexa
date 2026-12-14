import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiFailure, ApiSuccess, PageMeta, User } from '@udvexa/shared';

export const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

/** The only place the website talks to the network. */
export const http = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 20_000 });

// Kept in memory only, so scripts injected into a page cannot read it from storage.
let accessToken = '';
export const setAccessToken = (token: string) => { accessToken = token; };

let onSessionEnd = () => {};
export const setSessionEndHandler = (handler: () => void) => { onSessionEnd = handler; };

http.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Shared so several requests failing at once trigger a single renewal.
let renewing: Promise<User> | null = null;
export function renewSession(): Promise<User> {
  renewing ??= http.post<ApiSuccess<{ user: User; accessToken: string }>>('/auth/refresh')
    .then((r) => {
      setAccessToken(r.data.data.accessToken);
      return r.data.data.user;
    })
    .finally(() => { renewing = null; });
  return renewing;
}

http.interceptors.response.use(undefined, async (error: AxiosError<ApiFailure>) => {
  const config = error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined;
  const isAuthCall = /\/auth\/(login|register|refresh|logout)/.test(config?.url ?? '');
  if (error.response?.status === 401 && config && !config.retried && !isAuthCall && accessToken) {
    config.retried = true;
    try {
      await renewSession();
    } catch (renewError) {
      // Only a refusal ends the session. A dropped connection does not.
      if (statusOf(renewError) === 401) {
        setAccessToken('');
        onSessionEnd();
      }
      throw error;
    }
    return http(config);
  }
  throw error;
});

export const statusOf = (error: unknown) => (axios.isAxiosError(error) ? error.response?.status ?? 0 : 0);

export function messageOf(error: unknown) {
  if (axios.isAxiosError<ApiFailure>(error)) {
    if (error.response?.data?.error?.message) return error.response.data.error.message;
    if (!error.response) return 'We could not reach the server. Check your connection and try again.';
  }
  return 'Something went wrong. Try again in a moment.';
}

export function fieldErrorsOf(error: unknown) {
  return (axios.isAxiosError<ApiFailure>(error) && error.response?.data?.error?.details) || [];
}

/* Small wrappers that unwrap the standard { success, message, data, meta } response. */
export const get = async <T>(url: string, params?: Record<string, unknown>) => (await http.get<ApiSuccess<T>>(url, { params })).data.data;
export const getPage = async <T>(url: string, params?: Record<string, unknown>): Promise<{ items: T[]; meta: PageMeta }> => {
  const { data } = await http.get<ApiSuccess<T[]>>(url, { params });
  return { items: data.data, meta: data.meta! };
};
export const send = async <T = unknown>(method: 'post' | 'put' | 'patch' | 'delete', url: string, body?: unknown) =>
  (await http.request<ApiSuccess<T>>({ method, url, data: body })).data;
