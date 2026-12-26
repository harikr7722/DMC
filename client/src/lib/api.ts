const TOKEN_KEY = 'solara_auth_token';
const SESSION_KEY = 'solara_cart_session';
const CURRENCY_KEY = 'solara_currency';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getCartSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `sess_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function getStoredCurrency(): string {
  return localStorage.getItem(CURRENCY_KEY) || 'USD';
}

export function setStoredCurrency(curr: string): void {
  localStorage.setItem(CURRENCY_KEY, curr.toUpperCase());
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { currencyOverride?: string } = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Cart-Session': getCartSessionId(),
    'X-Currency': options.currencyOverride || getStoredCurrency(),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      (data as { error?: string }).error || `Request failed (${res.status})`,
      res.status,
      (data as { details?: unknown }).details
    );
  }
  return data as T;
}

export function trackRecentlyViewed(item: {
  category: 'hotel' | 'transfer' | 'activity';
  productId: string;
  title: string;
  subtitle: string;
  image: string;
  priceFromUsd: number;
  link: string;
}): void {
  apiRequest('/recently-viewed', {
    method: 'POST',
    body: JSON.stringify(item),
  }).catch(() => {});
}
