/**
 * API Client for ApplianceHub Backend
 * UPDATED with all 70+ endpoints
 * Last Updated: May 17, 2026
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:3001';

// Types
export interface ApiResponse<T> {
  data?: T;
  total?: number;
  limit?: number;
  offset?: number;
  statusCode?: number;
  message?: string;
  error?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    business_id: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  business_id: string;
  is_active: boolean;
  created_at: string;
}

export interface RequestConfig extends RequestInit {
  params?: Record<string, any>;
}

/**
 * Token Management
 */
class TokenManager {
  private static STORAGE_KEY_ACCESS = 'ah_access_token';
  private static STORAGE_KEY_REFRESH = 'ah_refresh_token';
  private static STORAGE_KEY_USER = 'ah_user';

  static getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.STORAGE_KEY_ACCESS);
  }

  static getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.STORAGE_KEY_REFRESH);
  }

  static getUser(): any | null {
    if (typeof window === 'undefined') return null;
    const user = localStorage.getItem(this.STORAGE_KEY_USER);
    return user ? JSON.parse(user) : null;
  }

  static setTokens(accessToken: string, refreshToken: string, user?: any): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(this.STORAGE_KEY_ACCESS, accessToken);
    localStorage.setItem(this.STORAGE_KEY_REFRESH, refreshToken);
    if (user) {
      localStorage.setItem(this.STORAGE_KEY_USER, JSON.stringify(user));
    }
  }

  static clearTokens(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(this.STORAGE_KEY_ACCESS);
    localStorage.removeItem(this.STORAGE_KEY_REFRESH);
    localStorage.removeItem(this.STORAGE_KEY_USER);
  }

  static async refreshAccessToken(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (response.ok) {
        const data = (await response.json()) as ApiResponse<AuthResponse>;
        if (data.data?.access_token) {
          this.setTokens(data.data.access_token, data.data.refresh_token);
          return data.data.access_token;
        }
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }

    this.clearTokens();
    return null;
  }
}

/**
 * Make API request with error handling and authentication
 */
async function apiCall<T>(
  endpoint: string,
  config: RequestConfig = {}
): Promise<ApiResponse<T>> {
  try {
    const { params, ...fetchConfig } = config;

    let url = `${API_URL}${endpoint}`;
    if (params) {
      const queryString = new URLSearchParams(
        Object.entries(params).reduce((acc, [key, value]) => {
          if (value !== undefined && value !== null) {
            acc[key] = String(value);
          }
          return acc;
        }, {} as Record<string, string>)
      );
      if (queryString.toString()) {
        url += `?${queryString.toString()}`;
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(fetchConfig.headers as Record<string, string>),
    };

    const token = TokenManager.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response = await fetch(url, {
      ...fetchConfig,
      headers,
    });

    if (response.status === 401 && !endpoint.includes('/auth/')) {
      const newToken = await TokenManager.refreshAccessToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(url, {
          ...fetchConfig,
          headers,
        });
      }
    }

    const responseData = await response.json();

    if (!response.ok) {
      console.error('API Error:', {
        status: response.status,
        endpoint,
        data: responseData,
      });
      throw new Error(responseData.message || `HTTP ${response.status}`);
    }

    if (responseData.user || responseData.access_token) {
      return { data: responseData } as ApiResponse<T>;
    }

    return responseData as ApiResponse<T>;
  } catch (error) {
    console.error('API Call Failed:', {
      endpoint,
      error: error instanceof Error ? error.message : error,
    });
    throw error;
  }
}

/**
 * AUTHENTICATION API
 */
export const authApi = {
  register: (data: { email: string; password: string; name: string; business_name: string }) =>
    apiCall<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (email: string, password: string) =>
    apiCall<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getProfile: () =>
    apiCall<UserProfile>('/auth/me'),

  refresh: () =>
    apiCall('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: TokenManager.getRefreshToken() }),
    }),

  logout: () =>
    apiCall('/auth/logout', {
      method: 'POST',
    }),
};

/**
 * APPLIANCES API
 */
export const appliancesApi = {
  getByBusiness: (businessId: string, limit = 50, offset = 0) =>
    apiCall(`/appliances/business/${businessId}`, {
      params: { limit, offset },
    }),

  getById: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}`),

  create: (data: any) =>
    apiCall('/appliances', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (applianceId: string, data: any) =>
    apiCall(`/appliances/${applianceId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}`, {
      method: 'DELETE',
    }),

  // Documents
  getDocuments: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}/documents`),

  uploadDocument: (applianceId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetch(`${API_URL}/appliances/${applianceId}/documents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TokenManager.getAccessToken()}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  // Claims
  getClaims: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}/claims`),

  // Bookings
  getBookings: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}/bookings`),

  // QR Codes
  getQrCodes: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}/qrcodes`),

  // Statistics
  getStats: (applianceId: string) =>
    apiCall(`/appliances/${applianceId}/stats`),
};

/**
 * DASHBOARD API
 */
export const dashboardApi = {
  getStats: (businessId: string) =>
    apiCall(`/dashboard/stats/${businessId}`),

  getAppliances: (businessId: string, limit = 50) =>
    apiCall(`/dashboard/appliances/${businessId}`, {
      params: { limit },
    }),

  getSummary: (businessId: string) =>
    apiCall(`/dashboard/summary/${businessId}`),

  getWarrantyStatus: (businessId: string) =>
    apiCall(`/dashboard/warranty-status/${businessId}`),

  getRecentActivity: (businessId: string, limit = 10) =>
    apiCall(`/dashboard/recent-activity/${businessId}`, {
      params: { limit },
    }),
};

/**
 * BUSINESSES API
 */
export const businessesApi = {
  getAll: (limit = 50, offset = 0) =>
    apiCall('/businesses', {
      params: { limit, offset },
    }),

  getById: (businessId: string) =>
    apiCall(`/businesses/${businessId}`),

  create: (data: any) =>
    apiCall('/businesses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (businessId: string, data: any) =>
    apiCall(`/businesses/${businessId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (businessId: string) =>
    apiCall(`/businesses/${businessId}`, {
      method: 'DELETE',
    }),

  getStats: (businessId: string) =>
    apiCall(`/businesses/${businessId}/stats`),

  // ===== NEW: Business Users =====
  getUsers: (businessId: string) =>
    apiCall(`/businesses/${businessId}/users`),

  inviteUser: (businessId: string, email: string, role: string) =>
    apiCall(`/businesses/${businessId}/users/invite`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    }),

  removeUser: (businessId: string, userId: string) =>
    apiCall(`/businesses/${businessId}/users/${userId}`, {
      method: 'DELETE',
    }),

  // ===== NEW: API Keys & Webhooks =====
  getApiKey: (businessId: string) =>
    apiCall(`/businesses/${businessId}/api-key`),

  regenerateApiKey: (businessId: string) =>
    apiCall(`/businesses/${businessId}/api-key/regenerate`, {
      method: 'POST',
    }),

  getWebhook: (businessId: string) =>
    apiCall(`/businesses/${businessId}/webhook`),

  updateWebhook: (businessId: string, data: any) =>
    apiCall(`/businesses/${businessId}/webhook`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  testWebhook: (businessId: string, eventType: string) =>
    apiCall(`/businesses/${businessId}/webhook/test`, {
      method: 'POST',
      body: JSON.stringify({ event_type: eventType }),
    }),

  getPlan: (businessId: string) =>
    apiCall(`/businesses/${businessId}/plan`),
};

/**
 * CLAIMS API
 */
export const claimsApi = {
  getById: (claimId: string) =>
    apiCall(`/claims/${claimId}`),

  getByAppliance: (applianceId: string) =>
    apiCall(`/claims/appliance/${applianceId}`),

  create: (data: any) =>
    apiCall('/claims', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (claimId: string, data: any) =>
    apiCall(`/claims/${claimId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (claimId: string) =>
    apiCall(`/claims/${claimId}`, {
      method: 'DELETE',
    }),
};

/**
 * BOOKINGS API
 */
export const bookingsApi = {
  getById: (bookingId: string) =>
    apiCall(`/bookings/${bookingId}`),

  getByAppliance: (applianceId: string) =>
    apiCall(`/bookings/appliance/${applianceId}`),

  getByStatus: (status: string) =>
    apiCall(`/bookings/status/${status}`),

  getUpcoming: (limit = 50) =>
    apiCall('/bookings/upcoming/list', {
      params: { limit },
    }),

  create: (data: any) =>
    apiCall('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (bookingId: string, data: any) =>
    apiCall(`/bookings/${bookingId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (bookingId: string) =>
    apiCall(`/bookings/${bookingId}`, {
      method: 'DELETE',
    }),
};

/**
 * ACTIVITIES API
 */
export const activitiesApi = {
  getByBusiness: (businessId: string, limit = 50, offset = 0) =>
    apiCall(`/activities/business/${businessId}`, {
      params: { limit, offset },
    }),

  getByAppliance: (applianceId: string, limit = 50) =>
    apiCall(`/activities/appliance/${applianceId}`, {
      params: { limit },
    }),

  getByType: (businessId: string, type: string, limit = 50) =>
    apiCall(`/activities/business/${businessId}/type/${type}`, {
      params: { limit },
    }),

  getStats: (businessId: string, days = 30) =>
    apiCall(`/activities/business/${businessId}/stats`, {
      params: { days },
    }),

  log: (data: any) =>
    apiCall('/activities', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

/**
 * CHAT API
 */
export const chatApi = {
  getSession: (sessionId: string) =>
    apiCall(`/chat/session/${sessionId}`),

  getMessages: (sessionId: string, limit = 50, offset = 0) =>
    apiCall(`/chat/session/${sessionId}/messages`, {
      params: { limit, offset },
    }),

  getSessionsByAppliance: (applianceId: string) =>
    apiCall(`/chat/appliance/${applianceId}/sessions`),

  getActiveSessions: (limit = 50) =>
    apiCall('/chat/active/sessions', {
      params: { limit },
    }),

  createSession: (data: any) =>
    apiCall('/chat/session', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  addMessage: (sessionId: string, data: any) =>
    apiCall(`/chat/session/${sessionId}/message`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  endSession: (sessionId: string) =>
    apiCall(`/chat/session/${sessionId}/end`, {
      method: 'PUT',
    }),
};

/**
 * USER SETTINGS API - NEW
 */
export const userSettingsApi = {
  getNotificationSettings: (userId: string) =>
    apiCall(`/users/${userId}/notification-settings`),

  updateNotificationSettings: (userId: string, settings: any) =>
    apiCall(`/users/${userId}/notification-settings`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
};

/**
 * SUPPORT API - NEW
 */
export const supportApi = {
  submitContact: (data: { name: string; email: string; subject: string; message: string }) =>
    apiCall('/support/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

/**
 * Combine all APIs and export
 */
export const api = {
  auth: authApi,
  businesses: businessesApi,
  appliances: appliancesApi,
  dashboard: dashboardApi,
  claims: claimsApi,
  bookings: bookingsApi,
  activities: activitiesApi,
  chat: chatApi,
  userSettings: userSettingsApi,
  support: supportApi,
};

export { TokenManager };
export default api;
