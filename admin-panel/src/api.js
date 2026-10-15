
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const ADMIN_TOKEN_KEY = 'gogreen_admin_jwt_token';

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

export async function adminLogin(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.token) {
    throw new Error(
      data?.error || data?.message || 'Login failed.'
    );
  }

  if (data.user?.role?.toLowerCase() !== 'admin') {
    throw new Error('This account does not have administrator access.');
  }

  setAdminToken(data.token);
  return data.user;
}

export async function adminApiRequest(
  endpoint,
  options = {},
  requiresAdmin = false
) {
  const headers = { ...(options.headers || {}) };

  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAdmin) {
    const token = getAdminToken();

    if (!token) {
      throw new Error('Please log in to continue.');
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401 && requiresAdmin) {
    setAdminToken(null);
    throw new Error('Your session expired. Please log in again.');
  }

  if (!response.ok) {
    throw new Error(
      data?.error ||
        data?.message ||
        `Request failed with status ${response.status}`
    );
  }

  return data;
}
