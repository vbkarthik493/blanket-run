const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
export const AUTH_TOKEN_STORAGE_KEY = 'blanket-run-auth-token';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE) {
    throw new Error('VITE_API_URL is not set in .env.local');
  }
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const blanketApi = {
  // GET bundles & shelters from DynamoDB
  getBundles: () => request<any[]>('/bundles'),
  getShelters: () => request<any[]>('/shelters'),

  // POST new donation bundle
  createBundle: (payload: {
    bundleId: string;
    collectionPoint: string;
    itemType: string;
    quantity: number;
    status: string;
    donorId: string;
    donorEmail: string;
    createdBy: string;
    donorName?: string;
    notes?: string;
    pin?: string;
    pickupPin?: string;
    deliveryPin?: string;
    hubCoordinates?: { lat: number; lng: number };
    destinationCoordinates?: { lat: number; lng: number };
  }) =>
    request('/bundles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Claim a pickup route (duplicate-free via DynamoDB condition)
  claimBundle: (
    bundleId: string,
    volunteer: { volunteerId: string; volunteerEmail: string; shelterRequestId?: string },
  ) =>
    request('/claim', {
      method: 'POST',
      body: JSON.stringify({ bundleId, ...volunteer }),
    }),

  // Update bundle status (Picked Up / In Transit / Delivered)
  updateBundleStatus: (bundleId: string, status: string) =>
    request('/status', {
      method: 'POST',
      body: JSON.stringify({ bundleId, status }),
    }),
  // Submit a shelter/need-help request
  createShelterRequest: (payload: Record<string, any>) =>
    request('/shelters', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

// --- Additional GET routes ---
  getDashboard: () => request('/dashboard'),
  getCollectionPoints: () => request('/collection-points'),
  getNotifications: () => request('/notifications'),

  // --- Additional POST routes ---
  login: (payload: Record<string, any>) =>
    request('/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  signup: (payload: Record<string, any>) =>
    request('/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  requestPasswordReset: (email: string) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: { email: string; otp: string; newPassword: string }) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addCollectionPoint: (payload: Record<string, any>) =>
    request('/collection-points', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  confirmDelivery: (payload: Record<string, any>) =>
    request('/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProfile: (payload: Record<string, any>) =>
    request('/profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reviewShelterRequest: (payload: Record<string, any>) =>
    request('/review', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};