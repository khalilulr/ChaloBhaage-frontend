export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly traceId?: string;

  constructor(status: number, code: string, message: string, details?: unknown, traceId?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.traceId = traceId;
  }
}

export interface ApiEnvelope<T> {
  data: T | null;
  error: {
    code?: string;
    message?: string;
    details?: unknown;
    trace_id?: string;
  } | null;
}

export interface RefreshPair {
  accessToken: string;
  refreshToken: string;
}

export interface ApiClientDeps {
  baseUrl: string | (() => string);
  fetchImpl?: typeof fetch;
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  getIsOffline?: () => boolean;
  onTokensRefreshed: (tokens: RefreshPair) => void;
  onAuthInvalidated: () => void;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
  retryOn401?: boolean;
  headers?: Record<string, string>;
  overrideAccessToken?: string | null;
}

function normalizeUrl(base: string, path: string): string {
  const cleanBase = base.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export function createApiClient(deps: ApiClientDeps) {
  const fetchFn = deps.fetchImpl ?? fetch;
  let refreshPromise: Promise<RefreshPair | null> | null = null;

  const resolveBase = () => (typeof deps.baseUrl === "function" ? deps.baseUrl() : deps.baseUrl);

  async function executeRefresh(refreshToken: string): Promise<RefreshPair | null> {
    const url = normalizeUrl(resolveBase(), "/v1/auth/refresh");
    let response: Response;
    try {
      response = await fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch {
      throw new ApiError(0, "NETWORK_ERROR", "Network error while refreshing session.");
    }

    const parsed = (await response.json().catch(() => null)) as ApiEnvelope<{
      access_token: string;
      refresh_token: string;
    }> | null;

    if (response.status === 401 || response.status === 403) {
      deps.onAuthInvalidated();
      return null;
    }

    if (!response.ok || !parsed || parsed.error || !parsed.data?.access_token) {
      throw new ApiError(
        response.status,
        parsed?.error?.code ?? "REFRESH_FAILED",
        parsed?.error?.message ?? "Unable to refresh session.",
        parsed?.error?.details,
        parsed?.error?.trace_id
      );
    }

    const pair: RefreshPair = {
      accessToken: parsed.data.access_token,
      refreshToken: parsed.data.refresh_token,
    };
    deps.onTokensRefreshed(pair);
    return pair;
  }

  async function singleFlightRefresh(): Promise<RefreshPair | null> {
    if (refreshPromise) {
      return refreshPromise;
    }
    const rt = deps.getRefreshToken();
    if (!rt) {
      deps.onAuthInvalidated();
      return null;
    }
    refreshPromise = executeRefresh(rt).finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  }

  async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    if (deps.getIsOffline?.()) {
      throw new ApiError(
        0,
        "NETWORK_OFFLINE",
        "You are offline. Check your connection and try again."
      );
    }

    const useAuth = options.auth !== false;
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(options.headers ?? {}),
    };

    if (options.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    if (useAuth) {
      const token =
        options.overrideAccessToken !== undefined
          ? options.overrideAccessToken
          : deps.getAccessToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    let response: Response;
    try {
      response = await fetchFn(normalizeUrl(resolveBase(), path), {
        method: options.method ?? "GET",
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      throw new ApiError(
        0,
        "NETWORK_ERROR",
        "Unable to reach ChaloBhaage servers. Check your connection and try again."
      );
    }

    if (response.status === 401 && useAuth && options.retryOn401 !== false) {
      const refreshed = await singleFlightRefresh();
      if (refreshed?.accessToken) {
        return request<T>(path, {
          ...options,
          retryOn401: false,
          overrideAccessToken: refreshed.accessToken,
        });
      }
      throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Please sign in again.");
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const parsed = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

    if (!response.ok || (parsed && parsed.error)) {
      throw new ApiError(
        response.status,
        parsed?.error?.code ?? `HTTP_${response.status}`,
        parsed?.error?.message ?? `Request failed (${response.status}).`,
        parsed?.error?.details,
        parsed?.error?.trace_id
      );
    }

    if (!parsed || parsed.data === null || parsed.data === undefined) {
      throw new ApiError(
        response.status,
        "INVALID_RESPONSE",
        "Server returned an empty response payload."
      );
    }

    return parsed.data;
  }

  return { request };
}
