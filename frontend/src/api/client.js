const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('token');
}

export async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || res.statusText);
  }
  return data;
}

export const authApi = {
  login: (email, password) =>
    api('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => api('/auth/me'),
};

export const tenantApi = {
  branches: () => api('/tenant/branches'),
  services: () => api('/tenant/services'),
  specialists: (branchId) =>
    api(`/tenant/specialists${branchId ? `?branchId=${branchId}` : ''}`),
  bookings: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api(`/tenant/bookings${q ? `?${q}` : ''}`);
  },
  slots: (params) => {
    const q = new URLSearchParams(params).toString();
    return api(`/tenant/bookings/slots?${q}`);
  },
  createBooking: (body) =>
    api('/tenant/bookings', { method: 'POST', body }),
  cancelBooking: (id, reason) =>
    api(`/tenant/bookings/${id}/cancel`, { method: 'POST', body: { reason } }),
  attendance: (id, attended) =>
    api(`/tenant/bookings/${id}/attendance`, { method: 'POST', body: { attended } }),
  createService: (body) => api('/tenant/services', { method: 'POST', body }),
  faq: () => api('/tenant/faq'),
  createFaq: (body) => api('/tenant/faq', { method: 'POST', body }),
  conversations: (status) =>
    api(`/tenant/conversations${status ? `?status=${status}` : ''}`),
  conversation: (id) => api(`/tenant/conversations/${id}`),
  reply: (id, content) =>
    api(`/tenant/conversations/${id}/reply`, { method: 'POST', body: { content } }),
  clients: () => api('/tenant/clients'),
  client: (id) => api(`/tenant/clients/${id}`),
  waitlist: () => api('/tenant/waitlist'),
  aiStatus: () => api('/tenant/ai/status'),
};

export const superApi = {
  businesses: () => api('/businesses'),
  createBusiness: (body) =>
    api('/businesses', { method: 'POST', body }),
};

export const widgetApi = {
  sendMessage: (businessId, body) =>
    fetch(`${API_BASE}/channels/web/${businessId}/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
};

export const paymentApi = {
  status: (paymentRef) => api(`/payments/status/${paymentRef}`),
  simulate: (paymentRef) =>
    api(`/payments/simulate/${paymentRef}`, { method: 'POST' }),
};
