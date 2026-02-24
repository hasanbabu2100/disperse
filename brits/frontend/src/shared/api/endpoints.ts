import { apiClient } from './client';
import type { User, Role, Station, Train, Booking, TrainSearchResult } from '../types';

// ── Auth ──────────────────────────────────────────────
export const authApi = {
  login: (username: string, password: string, portal: string) =>
    apiClient.post('/auth/login/', { username, password, portal }),
  logout: (refresh: string) =>
    apiClient.post('/auth/logout/', { refresh }),
  me: () => apiClient.get<User>('/auth/me/'),
  changePassword: (data: object) => apiClient.post('/auth/change-password/', data),
  refreshToken: (refresh: string) =>
    apiClient.post('/auth/token/refresh/', { refresh }),
};

// ── Portal Menu ───────────────────────────────────────
export const portalApi = {
  menu: () => apiClient.get('/portal/menu/'),
  auditLog: (params?: object) => apiClient.get('/portal/audit-log/', { params }),
};

// ── Users ─────────────────────────────────────────────
export const usersApi = {
  list: (params?: object) => apiClient.get<{ results: User[] }>('/users/', { params }),
  get: (id: string) => apiClient.get<User>(`/users/${id}/`),
  create: (data: object) => apiClient.post<User>('/users/', data),
  update: (id: string, data: object) => apiClient.patch<User>(`/users/${id}/`, data),
  toggleActive: (id: string) => apiClient.post(`/users/${id}/toggle_active/`),
  resetPassword: (id: string, password: string) =>
    apiClient.post(`/users/${id}/reset_password/`, { password }),
};

// ── Roles ─────────────────────────────────────────────
export const rolesApi = {
  list: (params?: object) => apiClient.get<{ results: Role[] }>('/roles/roles/', { params }),
  get: (id: string) => apiClient.get<Role>(`/roles/roles/${id}/`),
  create: (data: object) => apiClient.post<Role>('/roles/roles/', data),
  update: (id: string, data: object) => apiClient.put<Role>(`/roles/roles/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/roles/roles/${id}/`),
};

// ── IP Whitelist ──────────────────────────────────────
export const ipApi = {
  list: (params?: object) => apiClient.get('/roles/ip-whitelist/', { params }),
  create: (data: object) => apiClient.post('/roles/ip-whitelist/', data),
  update: (id: string, data: object) => apiClient.patch(`/roles/ip-whitelist/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/roles/ip-whitelist/${id}/`),
  verify: (ip: string, type: string) =>
    apiClient.post('/roles/ip-whitelist/verify/', { ip_address: ip, ip_type: type }),
};

// ── Agents ────────────────────────────────────────────
export const agentsApi = {
  list: (params?: object) => apiClient.get('/roles/agents/', { params }),
  get: (id: string) => apiClient.get(`/roles/agents/${id}/`),
  create: (data: object) => apiClient.post('/roles/agents/', data),
  update: (id: string, data: object) => apiClient.patch(`/roles/agents/${id}/`, data),
  creditDeposit: (id: string, amount: number) =>
    apiClient.post(`/roles/agents/${id}/credit_deposit/`, { amount }),
};

// ── Railway ───────────────────────────────────────────
export const railwayApi = {
  stations: {
    list: (params?: object) => apiClient.get<{ results: Station[] }>('/railway/stations/', { params }),
    get: (id: string) => apiClient.get<Station>(`/railway/stations/${id}/`),
    create: (data: object) => apiClient.post('/railway/stations/', data),
    update: (id: string, data: object) => apiClient.patch(`/railway/stations/${id}/`, data),
  },
  trains: {
    list: (params?: object) => apiClient.get<{ results: Train[] }>('/railway/trains/', { params }),
    get: (id: string) => apiClient.get<Train>(`/railway/trains/${id}/`),
    create: (data: object) => apiClient.post('/railway/trains/', data),
    update: (id: string, data: object) => apiClient.patch(`/railway/trains/${id}/`, data),
    route: (id: string) => apiClient.get(`/railway/trains/${id}/route/`),
    schedule: (id: string, params?: object) =>
      apiClient.get(`/railway/trains/${id}/schedule/`, { params }),
  },
  schedules: {
    list: (params?: object) => apiClient.get('/railway/schedules/', { params }),
    create: (data: object) => apiClient.post('/railway/schedules/', data),
    cancel: (id: string, reason: string) =>
      apiClient.post(`/railway/schedules/${id}/cancel/`, { reason }),
    delay: (id: string, minutes: number) =>
      apiClient.post(`/railway/schedules/${id}/delay/`, { delay_minutes: minutes }),
  },
  fares: {
    list: (params?: object) => apiClient.get('/railway/fares/', { params }),
    create: (data: object) => apiClient.post('/railway/fares/', data),
    update: (id: string, data: object) => apiClient.patch(`/railway/fares/${id}/`, data),
  },
  search: (data: object) => apiClient.post<{ results: TrainSearchResult[] }>('/railway/search/', data),
};

// ── Tickets ───────────────────────────────────────────
export const ticketsApi = {
  seatMap: (scheduleId: string, coachClass?: string) =>
    apiClient.get('/tickets/seats/', {
      params: { schedule_id: scheduleId, coach_class: coachClass }
    }),
  holdSeats: (data: object) => apiClient.post('/tickets/hold/', data),
  createBooking: (data: object) => apiClient.post('/tickets/bookings/create_booking/', data),
  getByPnr: (pnr: string, phone?: string) =>
    apiClient.get('/tickets/bookings/by_pnr/', { params: { pnr, phone } }),
  bookings: {
    list: (params?: object) => apiClient.get<{ results: Booking[] }>('/tickets/bookings/', { params }),
    get: (id: string) => apiClient.get<Booking>(`/tickets/bookings/${id}/`),
    cancel: (id: string, reason: string) =>
      apiClient.post(`/tickets/bookings/${id}/cancel/`, { reason }),
    qrCode: (id: string) => apiClient.get(`/tickets/bookings/${id}/qr_code/`, { responseType: 'blob' }),
  },
  tteVerify: (data: object) => apiClient.post('/tickets/tte/verify/', data),
  cancellationPolicy: () => apiClient.get('/tickets/cancellation-policy/'),
};

// ── Payments ──────────────────────────────────────────
export const paymentsApi = {
  initiate: (data: object) => apiClient.post('/payments/initiate/', data),
  list: (params?: object) => apiClient.get('/payments/transactions/', { params }),
  refunds: (params?: object) => apiClient.get('/payments/refunds/', { params }),
  processRefund: (id: string) => apiClient.post(`/payments/refunds/${id}/process/`),
};
