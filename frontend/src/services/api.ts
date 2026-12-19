import type {
  DashboardSummary,
  ModelMetadata,
  Patient,
  PredictResponse,
  ScreeningType,
  StoredScreening,
  TokenResponse,
  User,
  UserRole,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const TOKEN_KEY = 'drss_access_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errData = await res.json();
      if (typeof errData.detail === 'string') {
        message = errData.detail;
      } else if (Array.isArray(errData.detail)) {
        message = errData.detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join('; ');
      }
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Public
  health: () => request<{ status: string; models_loaded: boolean; model_version: string | null }>('/health'),
  getModelsMetadata: () => request<ModelMetadata>('/models'),
  predictPublic: (screeningType: ScreeningType, features: Record<string, number>) =>
    request<PredictResponse>('/screenings/predict', {
      method: 'POST',
      body: JSON.stringify({ screening_type: screeningType, features }),
    }),

  // Auth
  login: (email: string, password: string) =>
    request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: () => request<User>('/auth/me'),

  // Patients
  listPatients: (search = '') =>
    request<Patient[]>(`/patients${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createPatient: (payload: {
    display_name: string;
    birth_date?: string | null;
    contact?: string | null;
    consent_recorded: boolean;
  }) => request<Patient>('/patients', { method: 'POST', body: JSON.stringify(payload) }),
  getPatient: (id: number | string) => request<Patient>(`/patients/${id}`),
  updatePatient: (
    id: number | string,
    payload: { display_name?: string; birth_date?: string | null; contact?: string | null; archived?: boolean }
  ) => request<Patient>(`/patients/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getPatientScreenings: (id: number | string) => request<StoredScreening[]>(`/patients/${id}/screenings`),

  // Stored Screenings
  createStoredScreening: (payload: {
    patient_id: number;
    screening_type: ScreeningType;
    features: Record<string, number>;
    notes?: string;
  }) => request<StoredScreening>('/screenings', { method: 'POST', body: JSON.stringify(payload) }),
  listScreenings: (params?: { screening_type?: string; prediction?: string }) => {
    const q = new URLSearchParams();
    if (params?.screening_type) q.set('screening_type', params.screening_type);
    if (params?.prediction !== undefined && params.prediction !== '') q.set('prediction', params.prediction);
    const qs = q.toString();
    return request<StoredScreening[]>(`/screenings${qs ? `?${qs}` : ''}`);
  },
  getScreeningDetail: (id: string) => request<StoredScreening>(`/screenings/${id}`),

  // Dashboard & Reports
  getDashboardSummary: () => request<DashboardSummary>('/dashboard/summary'),
  downloadCsvReport: async () => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/reports/screenings.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Gagal mengunduh laporan CSV');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'screenings_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  },

  // Admin Users
  listUsers: () => request<User[]>('/admin/users'),
  createUser: (payload: { full_name: string; email: string; password: string; role: UserRole }) =>
    request<User>('/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id: string, payload: { full_name?: string; role?: UserRole; is_active?: boolean }) =>
    request<User>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
};
