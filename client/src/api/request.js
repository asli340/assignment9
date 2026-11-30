const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";

export async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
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
