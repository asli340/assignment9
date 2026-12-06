const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";
export const TOKEN_STORAGE_KEY = "readinglist_auth_token";

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return { data: null, headers: response.headers };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !options.skipAuthRedirect) {
      setStoredToken(null);
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    const baseMessage = data?.error || `Request failed (${response.status})`;
    const detailsList = Array.isArray(data?.details) ? data.details : [];
    const err = new Error(
      detailsList.length > 0
        ? `${baseMessage}: ${detailsList.join(", ")}`
        : baseMessage
    );
    err.status = response.status;
    err.details = detailsList;
    throw err;
  }

  return { data, headers: response.headers };
}
