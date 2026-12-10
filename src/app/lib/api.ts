
import { translateErrorMessage, translateHttpError } from './errorMessages';

const BASE_URL = '/api';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

function getSelectedCompanyId(): string | null {
  return localStorage.getItem('selected_company_id');
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    
  };
  
  const companyId = getSelectedCompanyId();
  if (companyId) {
    headers['X-Company-Id'] = companyId;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include',
    });
  } catch (error) {
    throw new Error(translateErrorMessage(error));
  }

  let data: any;
  try {
    data = await res.json();
  } catch {
    if (!res.ok) throw new ApiError(translateHttpError(undefined, res.status), res.status);
    throw new Error('Сервер вернул ответ в неподдерживаемом формате.');
  }
  
  if (path === '/messages') {
    console.log(` API Response for ${path}:`, JSON.stringify(data, null, 2));
  }
  
  if (!res.ok) throw new ApiError(translateHttpError(data.error, res.status), res.status);
  return data.data ?? data;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
