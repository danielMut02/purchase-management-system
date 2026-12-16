//export const API_URL = 'http://localhost:8000';

export const API_URL = '';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = sessionStorage.getItem('token');
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  // No poner Content-Type si es FormData (el navegador lo hace solo)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    window.location.href = '/login';
  }

  return response;
}

export function getFastApiErrorMessage(data: any, fallback: string): string {
  if (!data) return fallback;

  // Si detail es un string (errores HTTP normales)
  if (typeof data.detail === 'string') {
    return data.detail;
  }

  // Si detail es un array (errores de validación 422 de FastAPI)
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail
      .map((err: any) => err.msg || JSON.stringify(err))
      .join('; ');
  }

  return fallback;
}