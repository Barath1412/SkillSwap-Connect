const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

let unauthorizedListener = null;

export function setUnauthorizedListener(callback) {
  unauthorizedListener = callback;
}

export async function api(path, { method = 'GET', body, token } = {}) {
  const authToken = token || localStorage.getItem('token');

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('token');
      if (unauthorizedListener) {
        unauthorizedListener();
      }
    }

    const errorMessage = (data && (data.error || data.message)) || `Request failed with status ${res.status}`;
    const error = new Error(errorMessage);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}
